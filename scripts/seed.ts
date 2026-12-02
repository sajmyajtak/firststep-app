/**
 * Seeds the database with demo partners, offers, users, claims, wallet
 * transactions, payouts and referrals.
 *
 *   npm run db:seed        (WIPES all existing data)
 *
 * Demo logins (password "heslo1234"):
 *   demo@firststep.cz   – user with rewards, pending claims and history
 *   admin@firststep.cz  – administrator
 *
 * Every offer is a referral program: the service pays the newcomer its own
 * "doporuč a získej" bonus (serviceBonus) and we may add ours on top (reward).
 * All partners below are fictional. Replace them with real programs, referral
 * codes and links in the admin before going live.
 */
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { deflateSync } from "node:zlib";
import bcrypt from "bcryptjs";
import type { ClaimStatus } from "../src/lib/db/schema";

const { db, client } = await import("../src/lib/db/index");
const s = await import("../src/lib/db/schema");

function rng(seed: number) {
  let x = seed >>> 0;
  return () => {
    x = (x + 0x6d2b79f5) >>> 0;
    let t = x;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(7);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)]!;
const DAY = 86_400_000;
const now = Date.now();
const ago = (days: number) => new Date(now - days * DAY);
const kc = (n: number) => n * 100;
const REFERRAL_BONUS = Number(process.env.REFERRAL_BONUS_CZK ?? 100) * 100;

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const usedCodes = new Set<string>();
function refCode() {
  let c = "";
  do c = Array.from({ length: 7 }, () => CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)]).join("");
  while (usedCodes.has(c));
  usedCodes.add(c);
  return c;
}
const clickId = () => Array.from({ length: 24 }, () => Math.floor(rand() * 16).toString(16)).join("");

async function insertMany<T>(table: Parameters<typeof db.insert>[0], rows: T[], size = 200) {
  for (let i = 0; i < rows.length; i += size) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await db.insert(table).values(rows.slice(i, i + size) as any);
  }
}

/* ------------------------------------------------------------------ */
/* Placeholder "screenshot" PNGs used as proof of completion            */
/* ------------------------------------------------------------------ */
function crc32(buf: Buffer) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function png(width: number, height: number, pixel: (x: number, y: number) => [number, number, number]) {
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 3 + 1)] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixel(x, y);
      const o = y * (width * 3 + 1) + 1 + x * 3;
      raw[o] = r;
      raw[o + 1] = g;
      raw[o + 2] = b;
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
const uploadDir = path.resolve(process.env.UPLOAD_DIR ?? "./data/uploads");
mkdirSync(uploadDir, { recursive: true });
const proofUrls: string[] = [];
const proofColors: [number, number, number][] = [
  [16, 185, 129],
  [14, 165, 233],
  [99, 102, 241],
  [245, 158, 11],
];
for (const [i, accent] of proofColors.entries()) {
  // a phone-screenshot-like image: header bar, a big check circle, a few text lines
  const name = `00000000-0000-4000-8000-00000000000${i + 1}.png`;
  const buf = png(240, 420, (x, y) => {
    if (y < 56) return accent;
    const dx = x - 120;
    const dy = y - 150;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 46) return d > 40 ? accent : [240, 253, 244];
    if (y > 230 && y < 242 && x > 40 && x < 200) return [60, 60, 70];
    if (y > 258 && y < 266 && x > 60 && x < 180) return [170, 170, 180];
    if (y > 280 && y < 288 && x > 50 && x < 190) return [170, 170, 180];
    if (y > 340 && y < 380 && x > 30 && x < 210) return accent;
    return [248, 250, 252];
  });
  writeFileSync(path.join(uploadDir, name), buf);
  proofUrls.push(`/api/files/${name}`);
}

/* ------------------------------------------------------------------ */
/* Wipe                                                                 */
/* ------------------------------------------------------------------ */
for (const t of [s.referralCodeReports, s.referralCodeUses, s.referralCodes, s.programSuggestions, s.bankTransactions, s.offerDismissals, s.notifications, s.transactions, s.payouts, s.claims, s.offers, s.partners, s.sessions, s.users]) {
  await db.delete(t);
}
const passwordHash = await bcrypt.hash("heslo1234", 10);

/* ------------------------------------------------------------------ */
/* Partners & offers (fictional)                                        */
/* ------------------------------------------------------------------ */
type SeedOffer = {
  partner: string;
  color: string;
  website: string;
  slug: string;
  title: string;
  category: string;
  reward: number; // our bonus on top (0 = none)
  serviceBonus?: number; // what the service itself gives the newcomer
  bonusNote?: string;
  code?: string; // official referral code entered at sign-up
  community?: boolean; // users may share their own codes
  summary: string;
  description: string;
  steps: string[];
  terms: string;
  time: number;
  difficulty: "easy" | "medium" | "hard";
  confirmDays: number;
  proof?: boolean;
  featured?: boolean;
  endsInDays?: number;
  popularity: number;
};

const OFFERS: SeedOffer[] = [
  {
    partner: "Horizont Banka",
    color: "#0ea5e9",
    website: "https://example.com/horizont",
    slug: "horizont-banka-ucet",
    title: "Založ si Účet Horizont a 5× zaplať kartou",
    category: "banks",
    reward: 1500,
    summary: "Běžný účet zdarma bez podmínek. Stačí ho otevřít online a během měsíce 5× zaplatit kartou.",
    description:
      "Účet Horizont je zdarma napořád, bez podmínek na příjem. Výběry z bankomatů v ČR zdarma, platby mobilem a okamžité platby v ceně.",
    steps: [
      "Klikni na „Začít“ a vyplň online žádost (cca 10 minut).",
      "Ověř svou totožnost v aplikaci banky pomocí dokladu.",
      "Do 30 dnů od založení zaplať kartou alespoň 5× (libovolná částka).",
      "Pošli nám snímek obrazovky s potvrzením o založení účtu.",
    ],
    terms:
      "Odměna platí pro nové klienty banky starší 18 let, kteří v posledních 24 měsících neměli u Horizont Banky účet. Účet musí být založen přes odkaz v aplikaci. Banka potvrzuje splnění do 45 dnů.",
    time: 15,
    difficulty: "medium",
    confirmDays: 45,
    featured: true,
    popularity: 1,
  },
  {
    partner: "Nova Banka",
    color: "#e11d48",
    website: "https://example.com/nova",
    slug: "nova-banka-ucet-plus",
    title: "Otevři si účet Nova Plus a nastav si příjem",
    category: "banks",
    reward: 1000,
    summary: "Účet s cashbackem 1 % z plateb kartou. Odměna za založení a první příchozí platbu.",
    description: "Nova Plus vrací 1 % z každé platby kartou a nabízí spořicí účet až s 4,5 % úrokem.",
    steps: [
      "Založ účet online přes náš odkaz.",
      "Pošli na účet první příchozí platbu (např. výplatu) alespoň 1 000 Kč.",
      "Potvrď nám splnění.",
    ],
    terms: "Pro nové klienty. Příchozí platba musí dorazit do 60 dnů od založení účtu.",
    time: 12,
    difficulty: "medium",
    confirmDays: 60,
    popularity: 0.7,
  },
  {
    partner: "Mincovna",
    color: "#8b5cf6",
    website: "https://example.com/mincovna",
    slug: "mincovna-prvni-platba",
    title: "Stáhni aplikaci Mincovna a pošli první platbu",
    category: "banks",
    reward: 500,
    summary: "Moderní mobilní banka v telefonu. Založení za 5 minut, odměna už po první platbě.",
    description: "Mincovna je mobilní banka s virtuálními kartami, sdílenými účty a okamžitými převody.",
    steps: ["Stáhni si aplikaci Mincovna přes náš odkaz.", "Projdi registrací a ověř totožnost.", "Pošli libovolnou platbu kartou nebo převodem."],
    terms: "Pro nové uživatele aplikace. Jedna odměna na osobu.",
    time: 8,
    difficulty: "easy",
    confirmDays: 14,
    featured: true,
    popularity: 1.2,
  },
  {
    partner: "Kotva Banka",
    color: "#0f766e",
    website: "https://example.com/kotva",
    slug: "kotva-studentsky-ucet",
    title: "Studentský účet Kotva pro 18–26 let",
    category: "banks",
    reward: 700,
    summary: "Účet pro studenty zdarma i s kartou. Odměna po založení a třech platbách.",
    description: "Studentský účet bez poplatků s výběry zdarma ze všech bankomatů v ČR.",
    steps: ["Založ účet online (potřebuješ občanku).", "Zaplať kartou alespoň 3×.", "Pošli nám snímek obrazovky z aplikace banky."],
    terms: "Nabídka je určena pro osoby ve věku 18–26 let, které nemají účet u Kotva Banky.",
    time: 15,
    difficulty: "easy",
    confirmDays: 30,
    endsInDays: 9,
    popularity: 0.5,
  },
  {
    partner: "Investio",
    color: "#16a34a",
    website: "https://example.com/investio",
    slug: "investio-prvni-investice",
    title: "Investuj prvních 1 000 Kč do ETF v Investiu",
    category: "invest",
    reward: 400,
    summary: "Začni pravidelně investovat. Odměna za první investici alespoň 1 000 Kč.",
    description: "Investio umožňuje investovat do ETF a akcií od 100 Kč bez poplatků za nákup.",
    steps: ["Zaregistruj se v Investiu přes náš odkaz.", "Ověř totožnost a vyplň investiční dotazník.", "Nakup ETF nebo akcie za alespoň 1 000 Kč."],
    terms: "Investice musí být držena alespoň 30 dní. Investování je spojeno s rizikem.",
    time: 20,
    difficulty: "medium",
    confirmDays: 40,
    popularity: 0.6,
  },
  {
    partner: "Spořka+",
    color: "#f59e0b",
    website: "https://example.com/sporka",
    slug: "sporka-sporici-ucet",
    title: "Spořicí účet Spořka+ s úrokem 4 %",
    category: "invest",
    reward: 350,
    summary: "Ulož si alespoň 5 000 Kč na spořicí účet a nech je tam 30 dní.",
    description: "Spořicí účet s úrokem 4 % ročně až do 500 000 Kč, peníze máš kdykoliv k dispozici.",
    steps: ["Otevři spořicí účet Spořka+.", "Vlož alespoň 5 000 Kč.", "Nech peníze na účtu alespoň 30 dní."],
    terms: "Pro nové klienty. Výše úroku se může měnit.",
    time: 10,
    difficulty: "easy",
    confirmDays: 45,
    popularity: 0.5,
  },
  {
    partner: "Zelený proud",
    color: "#22c55e",
    website: "https://example.com/zeleny-proud",
    slug: "zeleny-proud-elektrina",
    title: "Přejdi na zelenou elektřinu bez závazku",
    category: "energy",
    reward: 800,
    summary: "Elektřina ze 100% obnovitelných zdrojů za férovou cenu. Přechod vyřídí za tebe.",
    description: "Změnu dodavatele vyřídí Zelený proud kompletně za tebe včetně výpovědi u stávajícího dodavatele.",
    steps: [
      "Připrav si poslední vyúčtování elektřiny.",
      "Vyplň online formulář a podepiš smlouvu.",
      "Pošli nám snímek obrazovky s potvrzením objednávky.",
    ],
    terms: "Odměna je vyplacena po zahájení dodávky. Smlouva bez závazku, bez sankce za výpověď.",
    time: 15,
    difficulty: "easy",
    confirmDays: 60,
    featured: true,
    popularity: 0.8,
  },
  {
    partner: "Plynomat",
    color: "#f97316",
    website: "https://example.com/plynomat",
    slug: "plynomat-zmena-dodavatele",
    title: "Srovnej ceny a změň dodavatele plynu",
    category: "energy",
    reward: 600,
    summary: "Porovnání cen všech dodavatelů za 2 minuty. Odměna po podpisu nové smlouvy.",
    description: "Plynomat porovná nabídky dodavatelů podle tvé spotřeby a přechod vyřídí za tebe.",
    steps: ["Zadej svou roční spotřebu plynu.", "Vyber nejvýhodnějšího dodavatele.", "Podepiš smlouvu online."],
    terms: "Odměna po zahájení dodávky novým dodavatelem.",
    time: 15,
    difficulty: "medium",
    confirmDays: 75,
    popularity: 0.4,
  },
  {
    partner: "Volej.cz",
    color: "#6366f1",
    website: "https://example.com/volej",
    slug: "volej-neomezeny-tarif",
    title: "Přenes číslo k Volej.cz na neomezený tarif",
    category: "telco",
    reward: 400,
    summary: "Neomezené volání, SMS a 30 GB dat za 399 Kč měsíčně. Přenos čísla zdarma.",
    description: "Tarif bez závazku, přenos čísla během 2 pracovních dnů.",
    steps: ["Požádej svého operátora o ČVOP.", "Objednej si tarif přes náš odkaz.", "Aktivuj novou SIM kartu."],
    terms: "Odměna po aktivaci tarifu a zaplacení první faktury.",
    time: 15,
    difficulty: "easy",
    confirmDays: 45,
    popularity: 0.6,
  },
  {
    partner: "Optika Net",
    color: "#0284c7",
    website: "https://example.com/optika",
    slug: "optika-net-internet",
    title: "Objednej optický internet 1 Gb/s",
    category: "telco",
    reward: 700,
    summary: "Rychlý internet domů s instalací zdarma. Ověř dostupnost na své adrese.",
    description: "Optický internet bez omezení dat. Instalace technikem do 14 dnů.",
    steps: ["Ověř dostupnost na své adrese.", "Objednej tarif.", "Po instalaci pošli snímek potvrzení."],
    terms: "Nabídka platí jen v pokrytých lokalitách. Odměna po instalaci.",
    time: 10,
    difficulty: "medium",
    confirmDays: 45,
    endsInDays: 12,
    popularity: 0.3,
  },
  {
    partner: "Jistota pojišťovna",
    color: "#2563eb",
    website: "https://example.com/jistota",
    slug: "jistota-cestovni-pojisteni",
    title: "Celoroční cestovní pojištění od Jistoty",
    category: "insurance",
    reward: 200,
    summary: "Pojištění na všechny cesty v roce od 990 Kč. Sjednání online za 5 minut.",
    description: "Léčebné výlohy bez limitu, pojištění zavazadel i odpovědnosti.",
    steps: ["Spočítej cenu a sjednej pojištění online.", "Zaplať první platbu.", "Pošli snímek potvrzení."],
    terms: "Odměna po zaplacení pojistného.",
    time: 8,
    difficulty: "easy",
    confirmDays: 14,
    popularity: 0.7,
  },
  {
    partner: "AutoKlid",
    color: "#dc2626",
    website: "https://example.com/autoklid",
    slug: "autoklid-povinne-ruceni",
    title: "Sjednej si povinné ručení u AutoKlidu",
    category: "insurance",
    reward: 500,
    summary: "Srovnání 20 pojišťoven na jednom místě. Odměna za sjednání povinného ručení.",
    description: "AutoKlid porovná ceny a pomůže s výpovědí stávající smlouvy.",
    steps: ["Zadej údaje o autě.", "Vyber nejlepší nabídku a sjednej ji.", "Zaplať pojistné."],
    terms: "Odměna po zaplacení první splátky.",
    time: 15,
    difficulty: "medium",
    confirmDays: 30,
    popularity: 0.4,
  },
  {
    partner: "Košík Express",
    color: "#84cc16",
    website: "https://example.com/kosik",
    slug: "kosik-express-prvni-nakup",
    title: "První nákup potravin nad 1 000 Kč",
    category: "shopping",
    reward: 250,
    summary: "Nákup až ke dveřím za 90 minut. Odměna za první objednávku nad 1 000 Kč.",
    description: "Čerstvé potraviny s doručením v den objednání ve 40 městech.",
    steps: ["Zaregistruj se v Košík Express.", "Objednej nákup za alespoň 1 000 Kč.", "Převezmi objednávku."],
    terms: "Pouze pro nové zákazníky. Platí první dokončená objednávka.",
    time: 15,
    difficulty: "easy",
    confirmDays: 14,
    popularity: 1,
  },
  {
    partner: "Vracenka",
    color: "#14b8a6",
    website: "https://example.com/vracenka",
    slug: "vracenka-cashback",
    title: "Nakupuj s cashbackem přes Vracenku",
    category: "shopping",
    reward: 100,
    summary: "Vracej si až 10 % z nákupů ve 2 000 e-shopech. Odměna za registraci a první nákup.",
    description: "Cashbackový portál, který ti vrací část peněz z online nákupů.",
    steps: ["Zaregistruj se na Vracence.", "Nakup cokoliv přes jejich odkaz.", "Počkej na potvrzení cashbacku."],
    terms: "Odměna po potvrzení prvního cashbacku e-shopem.",
    time: 5,
    difficulty: "easy",
    confirmDays: 30,
    popularity: 0.9,
  },
  {
    partner: "StreamBox",
    color: "#a855f7",
    website: "https://example.com/streambox",
    slug: "streambox-premium",
    title: "Vyzkoušej StreamBox Premium na měsíc",
    category: "apps",
    reward: 150,
    summary: "Filmy a seriály bez reklam. Odměna za aktivaci předplatného — potvrdí se automaticky.",
    description: "Tisíce filmů a seriálů, české dabingy a stahování offline.",
    steps: ["Aktivuj si předplatné Premium přes náš odkaz.", "Zaplať první měsíc.", "Hotovo — potvrzení přijde automaticky."],
    terms: "Odměna po zaplacení prvního měsíce. Předplatné lze kdykoliv zrušit.",
    time: 5,
    difficulty: "easy",
    confirmDays: 7,
    proof: false,
    popularity: 1.1,
  },
  {
    partner: "Jazykovka",
    color: "#f43f5e",
    website: "https://example.com/jazykovka",
    slug: "jazykovka-7-dni",
    title: "Dokonči 7denní výzvu v aplikaci Jazykovka",
    category: "apps",
    reward: 120,
    summary: "Uč se anglicky 10 minut denně. Odměna za 7 dní v řadě.",
    description: "Aplikace na výuku jazyků s krátkými lekcemi a rozpoznáváním řeči.",
    steps: ["Stáhni si aplikaci Jazykovka.", "Splň lekci 7 dní v řadě.", "Pošli snímek obrazovky se sérií."],
    terms: "Série musí být nepřerušená.",
    time: 70,
    difficulty: "hard",
    confirmDays: 7,
    popularity: 0.5,
  },
  {
    partner: "Fitko Pass",
    color: "#0891b2",
    website: "https://example.com/fitko",
    slug: "fitko-pass-mesicni",
    title: "Kup si měsíční Fitko Pass",
    category: "apps",
    reward: 200,
    summary: "Jedna permanentka do 300 fitek a bazénů. Odměna za první měsíc.",
    description: "Fitko Pass funguje ve více než 300 sportovištích po celé ČR.",
    steps: ["Objednej si měsíční Fitko Pass.", "Navštiv libovolné sportoviště.", "Pošli snímek potvrzení."],
    terms: "Pro nové zákazníky.",
    time: 10,
    difficulty: "easy",
    confirmDays: 21,
    popularity: 0.4,
  },
  {
    partner: "Puls",
    color: "#111827",
    website: "https://example.com/puls",
    slug: "puls-karta-zdarma",
    title: "Založ si Puls a objednej kartu zdarma",
    category: "banks",
    reward: 300,
    serviceBonus: 400,
    bonusNote: "Puls připíše bonus do aplikace po 3 platbách kartou.",
    community: true,
    summary: "Mobilní účet s kartou zdarma a platbami v cizích měnách bez přirážky.",
    description: "Puls je mobilní účet s multiměnovými kapsami, virtuálními kartami a spořením na zaokrouhlování.",
    steps: ["Otevři Puls přes doporučovací odkaz nebo zadej kód.", "Ověř totožnost dokladem v aplikaci.", "Objednej kartu a zaplať s ní alespoň 3×."],
    terms: "Bonus od Pulsu dostane jen nový klient, který se zaregistruje přes doporučení. Platby musí proběhnout do 30 dnů.",
    time: 8,
    difficulty: "easy",
    confirmDays: 30,
    featured: true,
    popularity: 1.1,
  },
  {
    partner: "Brokee",
    color: "#0d9488",
    website: "https://example.com/brokee",
    slug: "brokee-akcie-zdarma",
    title: "Akcie zdarma za otevření účtu v Brokee",
    category: "invest",
    reward: 0,
    serviceBonus: 1000,
    bonusNote: "Brokee ti po prvním vkladu pošle náhodnou akcii v hodnotě až 1 000 Kč.",
    community: true,
    summary: "Broker bez poplatků za nákup. Za registraci přes doporučení dostaneš akcii zdarma.",
    description: "Brokee nabízí akcie a ETF z amerických a evropských burz bez poplatků za obchod do 100 000 Kč měsíčně.",
    steps: ["Zaregistruj se přes doporučovací odkaz.", "Ověř totožnost.", "Vlož na účet alespoň 500 Kč."],
    terms: "Hodnota akcie se losuje, většina akcií má hodnotu 100–300 Kč. Investování je spojeno s rizikem.",
    time: 15,
    difficulty: "medium",
    confirmDays: 21,
    popularity: 0.7,
  },
  {
    partner: "Kryptoport",
    color: "#f59e0b",
    website: "https://example.com/kryptoport",
    slug: "kryptoport-prvni-obchod",
    title: "Kup krypto za 2 500 Kč na Kryptoportu",
    category: "invest",
    reward: 250,
    serviceBonus: 250,
    bonusNote: "Kryptoport připíše bonus v bitcoinu po prvním obchodu.",
    code: "FSTEP250",
    community: true,
    summary: "Česká směnárna kryptoměn. Bonus od směnárny i od nás po prvním nákupu.",
    description: "Kryptoport umožňuje nákup bitcoinu a dalších kryptoměn bankovním převodem i kartou.",
    steps: ["Zaregistruj se a zadej doporučovací kód.", "Ověř totožnost.", "Nakup kryptoměny za alespoň 2 500 Kč."],
    terms: "Pro nové uživatele starší 18 let. Kryptoměny jsou vysoce rizikové aktivum.",
    time: 20,
    difficulty: "medium",
    confirmDays: 30,
    popularity: 0.5,
  },
  {
    partner: "Jízdo",
    color: "#22c55e",
    website: "https://example.com/jizdo",
    slug: "jizdo-prvni-jizda",
    title: "Sleva na první jízdy s Jízdem",
    category: "mobility",
    reward: 0,
    serviceBonus: 150,
    bonusNote: "Sleva se odečte automaticky z prvních dvou jízd.",
    community: true,
    summary: "Odvoz po městě přes aplikaci. Zadej kód při registraci a první jízdy máš levněji.",
    description: "Jízdo jezdí ve 12 českých městech, platíš kartou v aplikaci a cenu vidíš předem.",
    steps: ["Stáhni si aplikaci Jízdo.", "Při registraci zadej kód od komunity.", "Objednej si první jízdu."],
    terms: "Jen pro nové uživatele aplikace. Sleva platí 30 dní od registrace.",
    time: 3,
    difficulty: "easy",
    confirmDays: 14,
    popularity: 1.2,
  },
  {
    partner: "Bistro Kurýr",
    color: "#ef4444",
    website: "https://example.com/bistro-kuryr",
    slug: "bistro-kuryr-objednavka",
    title: "Jídlo domů se slevou 200 Kč",
    category: "mobility",
    reward: 50,
    serviceBonus: 200,
    bonusNote: "Sleva 100 Kč na každou z prvních dvou objednávek nad 300 Kč.",
    community: true,
    summary: "Rozvoz z restaurací ve tvém městě. S kódem máš první dvě objednávky levněji.",
    description: "Bistro Kurýr rozváží z více než 3 000 restaurací, doprava je u většiny z nich zdarma.",
    steps: ["Zaregistruj se v aplikaci Bistro Kurýr.", "Zadej doporučovací kód.", "Objednej jídlo za alespoň 300 Kč."],
    terms: "Pro nové zákazníky. Slevu nelze kombinovat s jinými kódy.",
    time: 5,
    difficulty: "easy",
    confirmDays: 7,
    popularity: 1,
  },
  {
    partner: "Nocleh",
    color: "#0ea5e9",
    website: "https://example.com/nocleh",
    slug: "nocleh-prvni-pobyt",
    title: "Kredit 600 Kč na první ubytování",
    category: "travel",
    reward: 0,
    serviceBonus: 600,
    bonusNote: "Kredit dostaneš po prvním pobytu nad 2 500 Kč.",
    community: true,
    summary: "Apartmány a chaty po celé Evropě. Po prvním pobytu přes doporučení dostaneš kredit.",
    description: "Nocleh nabízí přes 200 000 ubytování, platbu na místě i bezplatné storno u většiny nabídek.",
    steps: ["Zaregistruj se přes doporučovací odkaz.", "Rezervuj pobyt za alespoň 2 500 Kč.", "Kredit dostaneš po odhlášení z ubytování."],
    terms: "Kredit platí 12 měsíců a lze ho využít na další rezervaci.",
    time: 10,
    difficulty: "easy",
    confirmDays: 60,
    popularity: 0.6,
  },
  {
    partner: "Toulka eSIM",
    color: "#7c3aed",
    website: "https://example.com/toulka",
    slug: "toulka-esim",
    title: "Data v zahraničí s Toulka eSIM",
    category: "travel",
    reward: 100,
    serviceBonus: 100,
    bonusNote: "Kredit 100 Kč na první balíček dat.",
    code: "TOULKA100",
    summary: "Levná data na cesty v 190 zemích. Bez výměny SIM, aktivace za 2 minuty.",
    description: "Toulka eSIM ti dá mobilní data v zahraničí za zlomek ceny roamingu.",
    steps: ["Stáhni aplikaci Toulka.", "Při registraci zadej doporučovací kód.", "Kup první datový balíček."],
    terms: "Telefon musí podporovat eSIM. Kredit nelze vyplatit.",
    time: 5,
    difficulty: "easy",
    confirmDays: 14,
    popularity: 0.5,
  },
];


/** Referral program details of the original offers: [bonus from the service, how it's paid, our bonus, official code, community codes]. */
const PROGRAM: Record<string, [number, string, number, string | null, boolean]> = {
  "horizont-banka-ucet": [1000, "Banka připíše bonus na účet do 30 dnů po 5. platbě kartou.", 500, "HORIZONT1000", true],
  "nova-banka-ucet-plus": [1500, "Banka pošle bonus po první příchozí platbě nad 1 000 Kč.", 0, null, true],
  "mincovna-prvni-platba": [500, "Mincovna připíše bonus do aplikace hned po první platbě.", 200, null, true],
  "kotva-studentsky-ucet": [500, "Banka připíše bonus po třetí platbě kartou.", 300, "KOTVA500", false],
  "investio-prvni-investice": [500, "Investio ti připíše ETF v hodnotě 500 Kč.", 200, null, true],
  "sporka-sporici-ucet": [300, "Bonus k úroku připíše Spořka+ po 30 dnech.", 200, null, false],
  "zeleny-proud-elektrina": [1000, "Sleva 1 000 Kč na první vyúčtování.", 300, "ZELENY1000", true],
  "plynomat-zmena-dodavatele": [0, "", 600, null, false],
  "volej-neomezeny-tarif": [300, "Kredit 300 Kč na první fakturu.", 200, null, true],
  "optika-net-internet": [500, "Sleva 500 Kč na první fakturu za internet.", 300, null, false],
  "jistota-cestovni-pojisteni": [0, "", 200, null, false],
  "autoklid-povinne-ruceni": [0, "", 500, null, false],
  "kosik-express-prvni-nakup": [300, "Kredit 300 Kč na nákup se odečte z první objednávky.", 100, null, true],
  "vracenka-cashback": [100, "Vracenka připíše bonus po prvním potvrzeném cashbacku.", 50, null, true],
  "streambox-premium": [0, "", 150, null, false],
  "jazykovka-7-dni": [0, "", 120, null, false],
  "fitko-pass-mesicni": [200, "Sleva 200 Kč na první měsíc permanentky.", 0, null, true],
};
for (const o of OFFERS) {
  const p = PROGRAM[o.slug];
  if (!p) continue;
  [o.serviceBonus, o.bonusNote, o.reward] = [p[0], p[1], p[2]];
  o.code = p[3] ?? undefined;
  o.community = p[4];
}

const partnerIds = new Map<string, string>();
for (const o of OFFERS) {
  if (partnerIds.has(o.partner)) continue;
  const id = crypto.randomUUID();
  partnerIds.set(o.partner, id);
  await db.insert(s.partners).values({ id, name: o.partner, color: o.color, website: o.website, description: "" });
}

const offerRows = OFFERS.map((o, i) => ({
  id: crypto.randomUUID(),
  partnerId: partnerIds.get(o.partner)!,
  slug: o.slug,
  title: o.title,
  category: o.category,
  reward: kc(o.reward),
  serviceBonus: kc(o.serviceBonus ?? 0),
  serviceBonusNote: o.bonusNote ?? "",
  referralCode: o.code ?? null,
  allowCommunityCodes: !!o.community,
  summary: o.summary,
  description: o.description,
  steps: o.steps,
  terms: o.terms,
  url: `${o.website}?ref=firststep&subid={click_id}`,
  timeMinutes: o.time,
  difficulty: o.difficulty,
  confirmDays: o.confirmDays,
  requiresProof: o.proof ?? true,
  isActive: true,
  isFeatured: !!o.featured,
  endsAt: o.endsInDays ? new Date(now + o.endsInDays * DAY) : null,
  createdAt: ago(120 - i * 5),
}));
await insertMany(s.offers, offerRows);
const offerBySlug = new Map(offerRows.map((o) => [o.slug, o]));

/* ------------------------------------------------------------------ */
/* Users                                                                */
/* ------------------------------------------------------------------ */
const FIRST = ["Jan", "Petr", "Lukáš", "Tereza", "Kateřina", "Michal", "Veronika", "Adam", "Barbora", "Filip", "Natálie", "Vojtěch", "Markéta", "Šimon", "Kristýna", "Daniel", "Zuzana", "Matěj", "Lenka", "Pavel", "Hana", "Jiří", "Simona", "Roman", "Ivana"];
const LAST = ["Novák", "Svoboda", "Dvořák", "Černý", "Procházka", "Kučera", "Veselý", "Horák", "Pokorný", "Pospíšil", "Hájek", "Jelínek", "Král", "Růžička", "Beneš", "Fiala", "Sedláček", "Doležal"];
const feminine = new Set(["Tereza", "Kateřina", "Veronika", "Barbora", "Natálie", "Markéta", "Kristýna", "Zuzana", "Lenka", "Hana", "Simona", "Ivana"]);
const surname = (first: string, last: string) =>
  !feminine.has(first)
    ? last
    : last.endsWith("ý")
      ? last.slice(0, -1) + "á"
      : last.endsWith("ek")
        ? last.slice(0, -2) + "ková"
        : last.endsWith("a")
          ? last.slice(0, -1) + "ová"
          : last + "ová";

type U = typeof s.users.$inferInsert & { id: string };
const userRows: U[] = [];
const admin: U = { id: crypto.randomUUID(), email: "admin@firststep.cz", name: "Admin FirstStep", role: "admin", passwordHash, referralCode: refCode(), createdAt: ago(200) };
const demo: U = {
  id: crypto.randomUUID(),
  email: "demo@firststep.cz",
  name: "Jana Nováková",
  passwordHash,
  referralCode: "JANA2026",
  payoutAccount: "19-2000145399/0800",
  payoutName: "Jana Nováková",
  walletActivatedAt: ago(30),
  dailyStreak: 3,
  lastDailyDate: new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Prague" }).format(new Date(now - DAY)),
  createdAt: ago(75),
};
usedCodes.add("JANA2026");
userRows.push(admin, demo);

const others: U[] = [];
const emails = new Set<string>();
for (let i = 0; i < 140; i++) {
  const first = pick(FIRST);
  const last = surname(first, pick(LAST));
  let base = `${first}.${last}`.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  let n = 1;
  while (emails.has(`${base}${n > 1 ? n : ""}`)) n++;
  base = `${base}${n > 1 ? n : ""}`;
  emails.add(base);
  const u: U = {
    id: crypto.randomUUID(),
    email: `${base}@example.cz`,
    name: `${first} ${last}`,
    passwordHash,
    referralCode: refCode(),
    createdAt: ago(5 + Math.pow(rand(), 1.4) * 170),
  };
  // ~30 % joined through a friend's invite
  if (others.length > 5 && rand() < 0.3) u.referredById = pick(others).id;
  others.push(u);
}
// two of the demo user's friends
others[0]!.referredById = demo.id;
others[0]!.createdAt = ago(40);
others[1]!.referredById = demo.id;
others[1]!.createdAt = ago(6);
userRows.push(...others);

/* ------------------------------------------------------------------ */
/* Claims, transactions, payouts                                        */
/* ------------------------------------------------------------------ */
const claimRows: (typeof s.claims.$inferInsert)[] = [];
const txRows: (typeof s.transactions.$inferInsert)[] = [];
const payoutRows: (typeof s.payouts.$inferInsert)[] = [];
const notifRows: (typeof s.notifications.$inferInsert)[] = [];
const firstApproved = new Map<string, Date>();

function addClaim(
  user: U,
  slug: string,
  status: ClaimStatus,
  startedDaysAgo: number,
  opts: { adminNote?: string; note?: string; proof?: boolean } = {},
) {
  const offer = offerBySlug.get(slug)!;
  const id = crypto.randomUUID();
  const startedAt = ago(startedDaysAgo);
  const submittedAt = status === "started" ? null : new Date(startedAt.getTime() + (0.2 + rand()) * DAY);
  const decidedAt =
    status === "approved" || status === "rejected"
      ? new Date(Math.min(now - 3600_000, submittedAt!.getTime() + (1 + rand() * offer.confirmDays * 0.6) * DAY))
      : null;
  claimRows.push({
    id,
    userId: user.id,
    offerId: offer.id,
    status,
    clickId: clickId(),
    reward: offer.reward,
    proofUrl: status !== "started" && offer.requiresProof && opts.proof !== false ? pick(proofUrls) : null,
    note: opts.note ?? null,
    adminNote: opts.adminNote ?? (status === "rejected" ? "Partner registraci nepotvrdil." : null),
    startedAt,
    submittedAt,
    decidedAt,
  });
  if (status === "approved" && offer.reward > 0) {
    txRows.push({
      userId: user.id,
      type: "reward",
      amount: offer.reward,
      description: `${OFFERS.find((o) => o.slug === slug)!.partner}: ${offer.title}`,
      claimId: id,
      createdAt: decidedAt!,
    });
  }
  if (status === "approved") {
    const prev = firstApproved.get(user.id);
    if (!prev || decidedAt! < prev) firstApproved.set(user.id, decidedAt!);
  }
}

// demo user — a realistic mix of states
addClaim(demo, "mincovna-prvni-platba", "approved", 60);
addClaim(demo, "kosik-express-prvni-nakup", "approved", 45);
addClaim(demo, "streambox-premium", "approved", 30, { proof: false });
addClaim(demo, "jistota-cestovni-pojisteni", "approved", 20);
addClaim(demo, "horizont-banka-ucet", "submitted", 12, { note: "Účet založen 3. 11., 5 plateb kartou hotovo." });
addClaim(demo, "zeleny-proud-elektrina", "started", 1);
addClaim(demo, "jazykovka-7-dni", "rejected", 25, {
  adminNote: "Na snímku je série jen 5 dní, podmínkou je 7 dní v řadě. Zkus to prosím znovu.",
});
txRows.push(
  { userId: demo.id, type: "daily", amount: 100, description: "Denní bonus — 1. den v řadě", createdAt: ago(3) },
  { userId: demo.id, type: "daily", amount: 100, description: "Denní bonus — 2. den v řadě", createdAt: ago(2) },
  { userId: demo.id, type: "daily", amount: 200, description: "Denní bonus — 3. den v řadě", createdAt: ago(1) },
);
const demoPayoutId = crypto.randomUUID();
payoutRows.push({
  id: demoPayoutId,
  userId: demo.id,
  amount: kc(500),
  account: demo.payoutAccount!,
  accountName: demo.name,
  status: "paid",
  createdAt: ago(28),
  processedAt: ago(27),
});
txRows.push({ userId: demo.id, type: "payout", amount: -kc(500), description: `Výběr na účet ${demo.payoutAccount}`, payoutId: demoPayoutId, createdAt: ago(28) });

// friend 0 completed a claim → both got the referral bonus
addClaim(others[0]!, "mincovna-prvni-platba", "approved", 35);
addClaim(others[1]!, "kosik-express-prvni-nakup", "started", 4);

// everyone else
for (const u of others.slice(2)) {
  const ageDays = (now - u.createdAt!.getTime()) / DAY;
  for (const o of OFFERS) {
    if (rand() > 0.16 * o.popularity) continue;
    const started = Math.max(0.5, rand() * ageDays);
    const r = rand();
    const window = o.confirmDays * 0.8;
    let status: ClaimStatus;
    if (started < 2) status = r < 0.6 ? "started" : "submitted";
    else if (started < window) status = r < 0.25 ? "started" : r < 0.7 ? "submitted" : r < 0.93 ? "approved" : "rejected";
    else status = r < 0.1 ? "started" : r < 0.18 ? "submitted" : r < 0.9 ? "approved" : "rejected";
    addClaim(u, o.slug, status, started);
  }
}

// referral bonuses for invited users with an approved claim
const byId = new Map(userRows.map((u) => [u.id, u]));
for (const u of others) {
  const at = firstApproved.get(u.id);
  if (!u.referredById || !at) continue;
  u.referralBonusPaid = true;
  const inviter = byId.get(u.referredById)!;
  txRows.push(
    { userId: u.id, type: "referral", amount: REFERRAL_BONUS, description: "Bonus za registraci přes pozvánku", createdAt: at },
    { userId: inviter.id, type: "referral", amount: REFERRAL_BONUS, description: `Bonus za pozvání: ${u.name}`, createdAt: at },
  );
}

// payouts: some users withdrew, a few are waiting for the admin
const balance = new Map<string, number>();
for (const t of txRows) balance.set(t.userId, (balance.get(t.userId) ?? 0) + t.amount);
let requested = 0;
for (const u of others.slice(2)) {
  const b = balance.get(u.id) ?? 0;
  if (b < kc(300) || rand() < 0.35) continue;
  const amount = Math.floor((b * (0.6 + rand() * 0.4)) / 10000) * 10000;
  if (amount < kc(200)) continue;
  const pending = requested < 7 && rand() < 0.35;
  u.walletActivatedAt = ago(45);
  if (pending) requested++;
  const id = crypto.randomUUID();
  const createdAt = pending ? ago(rand() * 2) : ago(3 + rand() * 40);
  const account = `${Math.floor(1e8 + rand() * 8e8)}/${pick(["0800", "0100", "0300", "2010", "0600", "5500", "3030"])}`;
  payoutRows.push({
    id,
    userId: u.id,
    amount,
    account,
    accountName: u.name,
    status: pending ? "requested" : "paid",
    createdAt,
    processedAt: pending ? null : new Date(createdAt.getTime() + DAY),
  });
  txRows.push({ userId: u.id, type: "payout", amount: -amount, description: `Výběr na účet ${account}`, payoutId: id, createdAt });
}

// demo user notifications
notifRows.push(
  {
    userId: demo.id,
    type: "claim_approved",
    title: "Odměna 200 Kč je ve tvé peněžence 🎉",
    body: "Výzva „Celoroční cestovní pojištění od Jistoty“ byla ověřena.",
    href: "/penezenka",
    createdAt: ago(5),
  },
  {
    userId: demo.id,
    type: "referral_bonus",
    title: `${others[0]!.name} splnil(a) první výzvu — máš ${REFERRAL_BONUS / 100} Kč`,
    body: "Odměna za pozvání je v peněžence.",
    href: "/pozvi-pratele",
    createdAt: ago(10),
    isRead: true,
  },
  {
    userId: demo.id,
    type: "claim_rejected",
    title: "Výzvu „Dokonči 7denní výzvu v aplikaci Jazykovka“ se nepodařilo ověřit",
    body: "Na snímku je série jen 5 dní, podmínkou je 7 dní v řadě.",
    href: "/nabidky/jazykovka-7-dni",
    createdAt: ago(8),
    isRead: true,
  },
  {
    userId: demo.id,
    type: "payout_paid",
    title: "Poslali jsme ti 500 Kč 💸",
    body: `Peníze dorazí na účet ${demo.payoutAccount} obvykle do 1–2 pracovních dnů.`,
    href: "/penezenka",
    createdAt: ago(27),
    isRead: true,
  },
);

await insertMany(s.users, userRows);
await insertMany(s.claims, claimRows);
await insertMany(s.transactions, txRows, 300);
await insertMany(s.payouts, payoutRows);
await insertMany(s.notifications, notifRows);

/* ------------------------------------------------------------------ */
/* Community referral codes                                             */
/* ------------------------------------------------------------------ */
const ascii = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
const codeRows: (typeof s.referralCodes.$inferInsert & { id: string })[] = [];
const useRows: (typeof s.referralCodeUses.$inferInsert)[] = [];
const notifCodeRows: (typeof s.notifications.$inferInsert)[] = [];
const communityOffers = offerRows.filter((o) => o.allowCommunityCodes);
const approvedBy = new Set(claimRows.filter((c) => c.status === "approved").map((c) => `${c.userId}:${c.offerId}`));
for (const o of communityOffers) {
  // people who already use the service share their own code
  const sharers = others.filter((u) => approvedBy.has(`${u.id}:${o.id}`)).slice(0, 6);
  for (const u of sharers) {
    const first = ascii(u.name.split(" ")[0]!);
    const byLink = rand() < 0.3;
    codeRows.push({
      id: crypto.randomUUID(),
      offerId: o.id,
      userId: u.id,
      code: byLink ? null : `${first}${Math.floor(100 + rand() * 900)}`,
      url: byLink ? `${OFFERS.find((x) => x.slug === o.slug)!.website}/invite/${first.toLowerCase()}${Math.floor(10 + rand() * 90)}` : null,
      createdAt: ago(2 + rand() * 60),
    });
  }
}
// the demo user shares codes for services they already use
for (const [slug, code] of [
  ["mincovna-prvni-platba", "JANA-MINCOVNA"],
  ["kosik-express-prvni-nakup", "JANAKOSIK"],
] as const) {
  codeRows.push({ id: crypto.randomUUID(), offerId: offerBySlug.get(slug)!.id, userId: demo.id, code, createdAt: ago(20) });
}
// newcomers got codes in rotation (least used first)
const useCount = new Map<string, number>();
const claimers = new Map<string, string[]>();
for (const c of claimRows) {
  if (!communityOffers.some((o) => o.id === c.offerId)) continue;
  claimers.set(c.offerId!, [...(claimers.get(c.offerId!) ?? []), c.userId!]);
}
for (const o of communityOffers) {
  const codes = codeRows.filter((c) => c.offerId === o.id);
  for (const userId of claimers.get(o.id) ?? []) {
    const options = codes.filter((c) => c.userId !== userId);
    if (!options.length || rand() < 0.4) continue;
    options.sort((a, b) => (useCount.get(a.id) ?? 0) - (useCount.get(b.id) ?? 0));
    const code = options[0]!;
    useCount.set(code.id, (useCount.get(code.id) ?? 0) + 1);
    useRows.push({ offerId: o.id, userId, codeId: code.id, createdAt: ago(rand() * 30) });
    if (code.userId === demo.id) {
      notifCodeRows.push({
        userId: demo.id,
        type: "code_used",
        title: "Tvůj doporučovací kód dostal nový zájemce",
        body: `${o.title}. Až se zaregistruje, bonus za doporučení ti pošle přímo služba.`,
        href: "/moje-kody",
        createdAt: ago(rand() * 14),
        isRead: rand() < 0.5,
      });
    }
  }
}
await insertMany(s.referralCodes, codeRows);
await insertMany(s.referralCodeUses, useRows);
await insertMany(s.notifications, notifCodeRows);
await insertMany(s.programSuggestions, [
  { userId: others[3]!.id, name: "Lékárna Zdraví+", url: "https://example.com/zdravi", bonus: "200 Kč sleva na první nákup", createdAt: ago(2) },
  { userId: others[7]!.id, name: "Autopůjčovna Kolo", url: null, bonus: "Kredit 300 Kč za doporučení", createdAt: ago(5) },
  { userId: demo.id, name: "Kavárna Zrnko (aplikace)", url: null, bonus: "Káva zdarma pro mě i kamaráda", createdAt: ago(9), status: "added" as const },
]);

// the demo user has a statement uploaded, so the overview shows spending tips
const { importStatement, demoStatementCsv } = await import("../src/lib/insights");
await importStatement(demo.id, demoStatementCsv());

const submitted = claimRows.filter((c) => c.status === "submitted").length;
console.log(
  `✓ Seed hotový: ${userRows.length} uživatelů, ${partnerIds.size} partnerů, ${offerRows.length} programů (${codeRows.length} kódů od komunity), ${claimRows.length} výzev (${submitted} ke schválení), ${payoutRows.length} výběrů (${requested} ke zpracování), ${txRows.length} pohybů v peněženkách`,
);
console.log("  Demo účty (heslo: heslo1234): demo@firststep.cz · admin@firststep.cz");
client.close();
