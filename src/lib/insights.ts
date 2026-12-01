/**
 * Spending insights from an imported bank statement (CSV export from internet
 * banking). Lines are categorised by keyword rules, recurring payments and
 * price rises are detected, and each finding becomes a tip in one of the three
 * pillars (save / protect / earn), linked to a matching partner offer.
 */
import { and, desc, eq, sql } from "drizzle-orm";
import type { PillarId } from "./constants";
import { db } from "./db";
import { bankTransactions, claims, notifications, offers } from "./db/schema";
import { qc } from "./db/sql";
import { activeOfferWhere } from "./offers";

export type SpendCategory =
  | "income"
  | "housing"
  | "energy"
  | "telco"
  | "streaming"
  | "insurance"
  | "bank_fees"
  | "loans"
  | "groceries"
  | "food_delivery"
  | "transport"
  | "shopping"
  | "transfers"
  | "other";

export const SPEND_META: Record<SpendCategory, { label: string; emoji: string }> = {
  income: { label: "Příjmy", emoji: "💰" },
  housing: { label: "Bydlení", emoji: "🏠" },
  energy: { label: "Energie", emoji: "⚡" },
  telco: { label: "Mobil a internet", emoji: "📱" },
  streaming: { label: "Předplatné", emoji: "📺" },
  insurance: { label: "Pojištění", emoji: "🛡️" },
  bank_fees: { label: "Poplatky bance", emoji: "🏦" },
  loans: { label: "Půjčky a splátky", emoji: "💳" },
  groceries: { label: "Potraviny", emoji: "🛒" },
  food_delivery: { label: "Rozvoz jídla", emoji: "🍕" },
  transport: { label: "Doprava", emoji: "🚗" },
  shopping: { label: "Nákupy", emoji: "🛍️" },
  transfers: { label: "Převody", emoji: "🔁" },
  other: { label: "Ostatní", emoji: "•" },
};

const RULES: [SpendCategory, RegExp][] = [
  ["loans", /(půjčk|pujck|úvěr|uver|splátk|splatk|nebankovn|mikroúvěr|leasing)/i],
  ["housing", /(nájem|najem|nájemné|najemne|hypoték|hypotek|svj|společenství vlastníků|fond oprav)/i],
  ["energy", /(elektřin|elektrin|elektrick|energi|plyn|distribuce|teplo|vodné|vodne)/i],
  ["telco", /(tarif|mobil|operátor|operator|internet|telekom|sim karta|paušál|pausal)/i],
  ["streaming", /(stream|předplatn|predplatn|premium|netflix|spotify|hbo|disney|youtube|voyo|skyshowtime|apple\.com|google one|hudba)/i],
  ["insurance", /(pojišť|pojist|pojišt|insurance|povinné ručení|povinne ruceni)/i],
  ["bank_fees", /(poplatek|vedení účtu|vedeni uctu|správa účtu|sprava uctu)/i],
  ["food_delivery", /(wolt|bolt food|dáme jídlo|dame jidlo|foodora|rozvoz|delivery)/i],
  ["groceries", /(potravin|supermarket|albert|billa|lidl|kaufland|tesco|penny|globus|rohlik|pekárn|pekarn|řeznictv|reznictv)/i],
  ["transport", /(benzín|benzin|nafta|čerpací|cerpaci|shell|orlen|omv|jízdenk|jizdenk|mhd|regiojet|dráhy|drahy|taxi|parkov)/i],
  ["shopping", /(e-shop|eshop|alza|mall\.|zalando|temu|aliexpress|amazon|obchod|drogerie|lékárn|lekarn)/i],
  ["transfers", /(převod|prevod|vlastní účet|vlastni ucet|spoření|sporeni)/i],
];

export function categorize(text: string, amount: number): SpendCategory {
  if (amount > 0) return /(převod|prevod|vlastní účet)/i.test(text) ? "transfers" : "income";
  for (const [cat, re] of RULES) if (re.test(text)) return cat;
  return "other";
}

/* ------------------------------------------------------------------ */
/* CSV parsing                                                          */
/* ------------------------------------------------------------------ */

export type ParsedLine = { date: string; amount: number; counterparty: string; description: string };

function splitCsvLine(line: string, delim: string) {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

function parseAmount(raw: string): number | null {
  let s = raw.replace(/\s| /g, "").replace(/(czk|kč|kc)$/i, "").replace("−", "-");
  if (!s) return null;
  // "1.234,56" → "1234.56"; "1,234.56" → "1234.56"
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else s = s.replace(/,/g, "");
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

function parseDate(raw: string): string | null {
  const s = raw.trim();
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return `${m[1]}-${m[2]!.padStart(2, "0")}-${m[3]!.padStart(2, "0")}`;
  m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})/.exec(s);
  if (m) return `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  return null;
}

const COL = {
  date: /datum|date|zaúčtování|zauctovani|splatnost|provedení/i,
  amount: /částka|castka|amount|objem|suma|hodnota/i,
  counterparty: /název protiúčtu|nazev protiuctu|protistrana|obchodník|obchodnik|merchant|příjemce|prijemce|plátce|platce|counterparty|název|nazev/i,
  description: /zpráva|zprava|popis|poznámka|poznamka|description|message|účel|ucel|detail|informace/i,
};

/** Parses a bank CSV export (`;`, `,` or tab separated, with or without a header row). */
export function parseStatementCsv(text: string): { lines: ParsedLine[]; skipped: number } {
  const rows = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (rows.length === 0) return { lines: [], skipped: 0 };
  const sample = rows.slice(0, 5).join("\n");
  const delim = [";", "\t", ","].map((d) => [d, sample.split(d).length] as const).sort((a, b) => b[1] - a[1])[0]![0];

  let idx = { date: 0, amount: 1, counterparty: -1, description: 2 };
  let start = 0;
  for (let r = 0; r < Math.min(rows.length, 15); r++) {
    const cells = splitCsvLine(rows[r]!, delim);
    const find = (re: RegExp) => cells.findIndex((c) => re.test(c));
    const d = find(COL.date);
    const a = find(COL.amount);
    if (d >= 0 && a >= 0) {
      idx = { date: d, amount: a, counterparty: find(COL.counterparty), description: find(COL.description) };
      start = r + 1;
      break;
    }
  }

  const lines: ParsedLine[] = [];
  let skipped = 0;
  for (const row of rows.slice(start, start + 5000)) {
    const cells = splitCsvLine(row, delim);
    const date = parseDate(cells[idx.date] ?? "");
    const amount = parseAmount(cells[idx.amount] ?? "");
    if (!date || amount === null || amount === 0) {
      skipped++;
      continue;
    }
    lines.push({
      date,
      amount,
      counterparty: (idx.counterparty >= 0 ? cells[idx.counterparty] : "")?.slice(0, 120) ?? "",
      description: (idx.description >= 0 ? cells[idx.description] : "")?.slice(0, 200) ?? "",
    });
  }
  return { lines, skipped };
}

/* ------------------------------------------------------------------ */
/* Import                                                               */
/* ------------------------------------------------------------------ */

export async function importStatement(userId: string, csv: string) {
  const { lines, skipped } = parseStatementCsv(csv);
  if (lines.length === 0) return { ok: false as const, error: "Ve výpisu jsem nenašel žádné platby. Zkontroluj, že je to CSV s datem a částkou." };
  await db.delete(bankTransactions).where(eq(bankTransactions.userId, userId));
  const rows = lines.map((l) => ({
    userId,
    ...l,
    category: categorize(`${l.counterparty} ${l.description}`, l.amount),
  }));
  for (let i = 0; i < rows.length; i += 200) await db.insert(bankTransactions).values(rows.slice(i, i + 200));

  const analysis = await analyze(userId);
  // send the most useful tips as messages, in the assistant's voice
  await db.delete(notifications).where(and(eq(notifications.userId, userId), eq(notifications.type, "insight")));
  const top = analysis.insights.slice(0, 4);
  if (top.length) {
    await db.insert(notifications).values(
      top.map((t, i) => ({
        userId,
        type: "insight" as const,
        title: t.message,
        body: t.body,
        href: t.offer ? `/nabidky/${t.offer.slug}` : "/propojit",
        createdAt: new Date(Date.now() - i * 1000),
      })),
    );
  }
  return { ok: true as const, imported: rows.length, skipped, analysis };
}

export async function deleteStatement(userId: string) {
  await db.delete(bankTransactions).where(eq(bankTransactions.userId, userId));
  await db.delete(notifications).where(and(eq(notifications.userId, userId), eq(notifications.type, "insight")));
}

/** A realistic three-month statement for trying the feature without a real export. */
export function demoStatementCsv(today = new Date()) {
  const lines = ["Datum;Částka;Název protiúčtu;Zpráva pro příjemce"];
  const fmt = (d: Date) => `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
  for (let m = 2; m >= 0; m--) {
    const base = new Date(today.getFullYear(), today.getMonth() - m, 1);
    const day = (n: number) => new Date(base.getFullYear(), base.getMonth(), Math.min(n, 28));
    const add = (d: number, amount: number, who: string, msg: string) =>
      lines.push(`${fmt(day(d))};${amount.toFixed(2).replace(".", ",")};${who};${msg}`);
    add(10, 42000, "Zaměstnavatel s.r.o.", "Mzda");
    add(12, -15500, "Bytové družstvo", "Nájem byt");
    add(15, -1890, "Energie Plus a.s.", "Záloha elektřina");
    add(15, -1250, "Plynárna Střed", "Záloha plyn");
    add(18, -599, "Mobilní operátor", "Tarif neomezeně");
    add(18, -499, "Internet Domů s.r.o.", "Internet 300 Mb/s");
    add(5, m === 0 ? -299 : -259, "StreamFlix", "Předplatné filmy a seriály");
    add(6, -169, "Hudba Premium", "Předplatné hudby");
    add(1, -129, "Moje banka", "Poplatek za vedení účtu");
    add(20, -2300, "Rychlé peníze a.s.", "Splátka půjčky");
    add(3, -1180, "Potraviny U Lípy", "Nákup");
    add(9, -1640, "Supermarket Klas", "Nákup kartou");
    add(16, -890, "Supermarket Klas", "Nákup kartou");
    add(23, -1320, "Potraviny U Lípy", "Nákup");
    add(13, -385, "Rozvoz jídla", "Objednávka večeře");
    add(26, -420, "Rozvoz jídla", "Objednávka");
    add(21, -1450, "Čerpací stanice Dálnice", "Benzín");
    add(25, -2190, "E-shop Elektro", "Objednávka sluchátka");
    add(27, -5000, "Převod na spoření", "Převod na vlastní účet");
  }
  return lines.join("\n");
}

/* ------------------------------------------------------------------ */
/* Analysis                                                             */
/* ------------------------------------------------------------------ */

export type Insight = {
  id: string;
  pillar: PillarId;
  /** Short message in the assistant's voice. */
  message: string;
  body: string;
  monthlyCzk?: number;
  offer?: { slug: string; title: string; reward: number } | null;
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

async function bestOffer(userId: string, category: string, match?: RegExp) {
  const list = await db
    .select({ slug: offers.slug, title: offers.title, reward: offers.reward })
    .from(offers)
    .where(
      and(
        activeOfferWhere(),
        eq(offers.category, category),
        sql`not exists (select 1 from ${claims} where ${qc(claims.offerId)} = ${qc(offers.id)} and ${qc(claims.userId)} = ${userId})`,
      ),
    )
    .orderBy(desc(offers.reward))
    .limit(20);
  const o = match ? list.find((x) => match.test(x.title)) : list[0];
  return o ?? null;
}

const czk = new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 });
const money = (minor: number) => czk.format(Math.round(Math.abs(minor) / 100));

export async function analyze(userId: string) {
  const rows = await db.query.bankTransactions.findMany({
    where: eq(bankTransactions.userId, userId),
    orderBy: bankTransactions.date,
  });
  const months = [...new Set(rows.map((r) => r.date.slice(0, 7)))].sort();
  const monthCount = Math.max(1, months.length);

  const byCategory = new Map<SpendCategory, number>();
  let totalIn = 0;
  let totalOut = 0;
  for (const r of rows) {
    const cat = r.category as SpendCategory;
    if (cat === "transfers") continue;
    if (r.amount > 0) totalIn += r.amount;
    else {
      totalOut += -r.amount;
      byCategory.set(cat, (byCategory.get(cat) ?? 0) + -r.amount);
    }
  }
  // averages are rounded to whole crowns
  const perMonth = (total: number) => Math.round(total / monthCount / 100) * 100;
  const monthly = (cat: SpendCategory) => perMonth(byCategory.get(cat) ?? 0);

  // recurring payments: same counterparty, money out, in at least two different months
  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    if (r.amount >= 0) continue;
    const key = norm(r.counterparty || r.description);
    if (!key) continue;
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  const recurring = [...groups.values()]
    .map((list) => {
      const ms = new Set(list.map((x) => x.date.slice(0, 7)));
      const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
      const last = sorted.at(-1)!;
      const prev = sorted.at(-2);
      return {
        name: last.counterparty || last.description,
        category: last.category as SpendCategory,
        months: ms.size,
        perMonth: Math.round(list.reduce((s, x) => s - x.amount, 0) / ms.size / 100) * 100,
        last: -last.amount,
        previous: prev ? -prev.amount : null,
      };
    })
    .filter((g) => g.months >= 2 && g.months >= monthCount - 1 && ["energy", "telco", "streaming", "insurance", "bank_fees", "loans", "housing"].includes(g.category))
    .map((g) => ({ ...g, increased: g.previous != null && g.last > g.previous * 1.04 }))
    .sort((a, b) => b.perMonth - a.perMonth);

  const insights: Insight[] = [];
  const push = async (i: Omit<Insight, "offer">, offerCategory?: string, match?: RegExp) => {
    insights.push({ ...i, offer: offerCategory ? await bestOffer(userId, offerCategory, match) : null });
  };

  for (const r of recurring.filter((x) => x.increased)) {
    await push(
      {
        id: `rise-${norm(r.name)}`,
        pillar: "save",
        message: `${r.name} ti teď účtuje ${money(r.last)} místo ${money(r.previous!)}.`,
        body: "Ukázat levnější varianty? U některých dostaneš za přechod ještě odměnu.",
        monthlyCzk: r.last / 100,
      },
      r.category === "streaming" ? "apps" : r.category === "telco" ? "telco" : r.category === "energy" ? "energy" : undefined,
      r.category === "streaming" ? /stream|film|seriál|předplatn/i : undefined,
    );
  }
  if (monthly("energy") > 0) {
    await push(
      {
        id: "energy",
        pillar: "save",
        message: `Za energie platíš asi ${money(monthly("energy"))} měsíčně.`,
        body: "Porovnej dodavatele. Při změně často ušetříš stovky korun ročně a u partnera dostaneš odměnu.",
        monthlyCzk: monthly("energy") / 100,
      },
      "energy",
    );
  }
  if (monthly("telco") >= 30000) {
    await push(
      {
        id: "telco",
        pillar: "save",
        message: `Mobil a internet tě stojí ${money(monthly("telco"))} měsíčně.`,
        body: "To je víc než běžné neomezené tarify. Zkus přejít a vezmi si odměnu za přenos čísla.",
        monthlyCzk: monthly("telco") / 100,
      },
      "telco",
    );
  }
  const subs = recurring.filter((r) => r.category === "streaming");
  if (subs.length >= 2) {
    await push(
      {
        id: "subscriptions",
        pillar: "save",
        message: `Máš ${subs.length} předplatná za ${money(subs.reduce((s, r) => s + r.perMonth, 0))} měsíčně.`,
        body: `${subs.map((s) => s.name).join(", ")}. Používáš je všechna? Jedno zrušené ušetří přes ${money(Math.min(...subs.map((s) => s.perMonth)) * 12)} ročně.`,
        monthlyCzk: subs.reduce((s, r) => s + r.perMonth, 0) / 100,
      },
      "apps",
      /stream|film|seriál|předplatn/i,
    );
  }
  if (monthly("bank_fees") > 0) {
    await push(
      {
        id: "bank-fees",
        pillar: "earn",
        message: `Bance platíš na poplatcích ${money(monthly("bank_fees"))} měsíčně.`,
        body: "Účty zdarma existují. Když si nový založíš přes nás, dostaneš ještě odměnu.",
        monthlyCzk: monthly("bank_fees") / 100,
      },
      "banks",
    );
  }
  if (monthly("loans") > 0) {
    await push({
      id: "loans",
      pillar: "protect",
      message: `Vidím splátky půjčky asi ${money(monthly("loans"))} měsíčně.`,
      body: "U nebankovních půjček bývá vysoké RPSN. Zkontroluj úrok a zvaž konsolidaci u banky. Novou rychlou půjčku si raději neber.",
      monthlyCzk: monthly("loans") / 100,
    });
  }
  if (monthly("transport") > 0 && monthly("insurance") === 0) {
    await push(
      {
        id: "car-insurance",
        pillar: "protect",
        message: "Tankuješ, ale nevidím platbu za pojištění auta.",
        body: "Máš povinné ručení placené jinde? Pokud ne, srovnej nabídky. Za sjednání přes nás je odměna.",
      },
      "insurance",
      /ručení|auto/i,
    );
  }
  if (monthly("insurance") === 0 && !insights.some((i) => i.id === "car-insurance")) {
    await push(
      {
        id: "travel-insurance",
        pillar: "protect",
        message: "Nevidím žádné pojištění.",
        body: "Celoroční cestovní pojištění stojí pár stovek a pokryje i drahé ošetření v zahraničí.",
      },
      "insurance",
      /cestovní/i,
    );
  }
  const shop = monthly("groceries") + monthly("shopping") + monthly("food_delivery");
  if (shop >= 200000) {
    await push(
      {
        id: "cashback",
        pillar: "earn",
        message: `Za nákupy utratíš asi ${money(shop)} měsíčně.`,
        body: "S cashbackem by se ti část vracela. Registrace zabere minutu a za první nákup je odměna.",
        monthlyCzk: shop / 100,
      },
      "shopping",
    );
  }
  const left = perMonth(totalIn - totalOut);
  if (left > 100000) {
    await push(
      {
        id: "savings",
        pillar: "earn",
        message: `Měsíčně ti zbývá asi ${money(left)}.`,
        body: "Na spořicím účtu nebo v ETF by pro tebe pracovaly. Za založení je odměna.",
        monthlyCzk: left / 100,
      },
      "invest",
    );
  }

  return {
    lines: rows.length,
    months,
    monthlyIn: perMonth(totalIn),
    monthlyOut: perMonth(totalOut),
    categories: [...byCategory.entries()]
      .map(([cat, total]) => ({ category: cat, monthly: perMonth(total) }))
      .sort((a, b) => b.monthly - a.monthly),
    recurring,
    insights,
  };
}

export type Analysis = Awaited<ReturnType<typeof analyze>>;

