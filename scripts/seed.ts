/**
 * Seeds the database with demo creators, fans, tiers, posts, memberships
 * and 12 months of payment history.
 *
 *   npm run db:seed
 *
 * Demo logins (password "heslo1234"):
 *   fan@firststep.cz   – fan with several memberships
 *   anna@firststep.cz  – creator with members and earnings
 */
import "dotenv/config";
import bcrypt from "bcryptjs";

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
const rand = rng(42);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)]!;
const DAY = 86_400_000;
const now = Date.now();
const FEE = Number(process.env.PLATFORM_FEE_PERCENT ?? 8);

function addMonths(d: Date, m: number) {
  const x = new Date(d);
  x.setMonth(x.getMonth() + m);
  return x;
}

async function insertMany<T>(table: Parameters<typeof db.insert>[0], rows: T[], size = 200) {
  for (let i = 0; i < rows.length; i += size) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await db.insert(table).values(rows.slice(i, i + size) as any);
  }
}

/* ------------------------------------------------------------------ */
/* Wipe                                                                 */
/* ------------------------------------------------------------------ */
for (const t of [
  s.messages,
  s.notifications,
  s.comments,
  s.postLikes,
  s.payments,
  s.posts,
  s.memberships,
  s.tiers,
  s.creators,
  s.sessions,
  s.users,
]) {
  await db.delete(t);
}

const passwordHash = await bcrypt.hash("heslo1234", 10);

/* ------------------------------------------------------------------ */
/* Creators                                                             */
/* ------------------------------------------------------------------ */
type SeedTier = { name: string; price: number; description: string; benefits: string[]; maxMembers?: number };
type SeedPost = {
  title: string;
  body: string;
  access: "public" | "members" | "paid";
  tier?: number; // index into tiers for minimum tier
  images?: number[]; // post art indexes 1..4
  pinned?: boolean;
  daysAgo: number;
};
type SeedCreator = {
  key: string;
  email: string;
  name: string;
  slug: string;
  category: string;
  headline: string;
  accent: string;
  about: string;
  links: { label: string; url: string }[];
  owner?: string; // personal name when the page name differs
  popularity: number; // relative number of members
  ageMonths: number;
  tiers: SeedTier[];
  posts: SeedPost[];
};

const CREATORS: SeedCreator[] = [
  {
    key: "anna",
    email: "anna@firststep.cz",
    name: "Anna Kovářová",
    slug: "annakovarova",
    category: "art",
    headline: "Kreslím komiks „Holka z paneláku“ a učím digitální ilustraci",
    accent: "#ff5c8a",
    about:
      "Ahoj! Jsem Anna, ilustrátorka z Brna. Už pět let kreslím webkomiks Holka z paneláku o dospívání na sídlišti, kávě a věčném hledání sebe sama.\n\nDíky vaší podpoře můžu kreslit na plný úvazek. Každý týden vychází nová stránka komiksu, jednou měsíčně natáčím záznam celé kresby od skici po finální barvy a podporovatelé dostávají PSD soubory a štětce, které sama používám.\n\nDěkuju, že jste tu. ❤️",
    links: [
      { label: "Instagram", url: "https://instagram.com" },
      { label: "Web s komiksem", url: "https://example.com" },
    ],
    popularity: 1,
    ageMonths: 14,
    tiers: [
      {
        name: "Kafíčko",
        price: 7900,
        description: "Malá podpora, velká radost. Dostaneš přístup ke všem stránkám o týden dřív.",
        benefits: ["Nové stránky komiksu o týden dřív", "Příspěvky jen pro členy", "Moje nekonečná vděčnost"],
      },
      {
        name: "Skicář",
        price: 19900,
        description: "Pro ty, kdo chtějí nakouknout pod pokličku a naučit se něco nového.",
        benefits: ["Vše z úrovně Kafíčko", "Měsíční timelapse celé kresby", "Skici a koncepty postav", "Moje štětce pro Procreate"],
      },
      {
        name: "Mecenáš umění",
        price: 49900,
        description: "Nejvyšší forma podpory — a k tomu fyzický dárek jednou za čtvrtletí.",
        benefits: ["Vše z úrovně Skicář", "PSD soubory všech stránek", "Podepsaný print poštou každé čtvrtletí", "Tvé jméno v tiráži komiksu"],
        maxMembers: 30,
      },
    ],
    posts: [
      {
        title: "Vítejte na mé stránce! Co tu najdete 👋",
        body: "Ahoj všichni! Tohle je místo, kde sdílím všechno, co souvisí s Holkou z paneláku i s mou další tvorbou.\n\nVeřejně tu najdete novinky a občas nějakou skicu. Členové dostávají stránky komiksu o týden dřív, timelapse videa a zákulisí. Úplně nahoře jsou pak PSD soubory a printy.\n\nDěkuju, že jste tu se mnou!",
        access: "public",
        pinned: true,
        images: [1],
        daysAgo: 160,
      },
      {
        title: "Kapitola 12, strana 4 — Ztracené klíče",
        body: "Nová stránka je tady! Tentokrát jsem si hrála s nočním osvětlením sídliště. Dejte vědět, jestli poznáte, který panelák to je 😄",
        access: "members",
        images: [2],
        daysAgo: 2,
      },
      {
        title: "Timelapse: od skici po barvy (47 minut)",
        body: "Celý proces kresby titulní stránky kapitoly 12. Ve videu komentuju, proč volím jaké barvy a jak pracuju se světlem.\n\nPSD i štětce najdete v příloze pro úroveň Mecenáš umění.",
        access: "paid",
        tier: 1,
        images: [3, 4],
        daysAgo: 6,
      },
      {
        title: "Koncepty nové postavy: Babi Hedvika",
        body: "Do příběhu přichází nová postava — babička, která ví všechno o všech v domě. Tady jsou tři varianty. Která se vám líbí nejvíc?",
        access: "paid",
        tier: 1,
        images: [2, 1, 4],
        daysAgo: 13,
      },
      {
        title: "Jak kreslím mraky za 5 minut (mini tutoriál)",
        body: "Spousta z vás se ptala na mraky na pozadí. Tady je můj postup ve třech krocích:\n\n1. Velký měkký štětec, světlá barva oblohy.\n2. Tvar mraků gumou s nízkou průhledností.\n3. Pár ostrých hran nahoře, kam svítí slunce.\n\nA hotovo! Zkuste to a pošlete mi výsledky.",
        access: "public",
        images: [4],
        daysAgo: 20,
      },
      {
        title: "Kapitola 12, strana 3",
        body: "Strana 3 je venku. Děkuju za trpělivost — tahle mi trvala skoro dvakrát déle než obvykle kvůli všem těm detailům v kuchyni.",
        access: "members",
        images: [1],
        daysAgo: 9,
      },
      {
        title: "PSD balíček — kapitola 11",
        body: "Kompletní vrstvené soubory všech stránek kapitoly 11. Prosím, nesdílejte je dál — jsou jen pro vás. 💛",
        access: "paid",
        tier: 2,
        daysAgo: 30,
      },
      {
        title: "Měsíční report: co se povedlo v říjnu",
        body: "Říjen byl náročný, ale krásný. Vyšly 4 stránky, jeden timelapse a díky vám jsem si mohla koupit nový tablet. Děkuju každému z vás!\n\nV listopadu chystám speciální příběh o Dušičkách.",
        access: "members",
        daysAgo: 40,
      },
    ],
  },
  {
    key: "tomas",
    owner: "Tomáš Horák",
    email: "tomas@firststep.cz",
    name: "Hlučné ticho",
    slug: "hlucneticho",
    category: "podcast",
    headline: "Podcast o lidech, kteří změnili obor. Každé úterý nový díl.",
    accent: "#f5b700",
    about:
      "Hlučné ticho je rozhovorový podcast Tomáše Horáka. Bavíme se s lidmi, kteří v půlce kariéry zahodili jistotu a začali znovu — od programátorek, které se staly truhlářkami, po manažery, kteří teď pečou chleba.\n\nPodcast je zdarma a vždycky bude. Členové ale dostávají rozšířené verze rozhovorů bez střihu, bonusové díly a hlasují o dalších hostech.",
    links: [{ label: "Spotify", url: "https://open.spotify.com" }],
    popularity: 0.8,
    ageMonths: 12,
    tiers: [
      { name: "Posluchač", price: 5900, description: "Podpoř nezávislý podcast.", benefits: ["Díly o den dřív", "Jméno v poděkování"] },
      { name: "Insider", price: 14900, description: "Celé nesestříhané rozhovory a bonusy.", benefits: ["Vše z úrovně Posluchač", "Nesestříhané verze rozhovorů", "Měsíční bonusový díl", "Hlasování o hostech"] },
    ],
    posts: [
      { title: "Díl 87: Z korporátu do truhlárny", body: "Jana dvanáct let řídila projekty v bance. Dnes vyrábí stoly z masivu a říká, že je poprvé v životě klidná. Proč se rozhodla skončit a co jí to vzalo?", access: "public", images: [1], daysAgo: 3, pinned: true },
      { title: "Nesestříhaná verze: Jana (2 h 14 min)", body: "Celý rozhovor bez střihu — včetně části o penězích, kterou jsme do veřejné verze nedali.", access: "paid", tier: 1, daysAgo: 3 },
      { title: "Hlasování: kdo bude host v prosinci?", body: "Máme tři kandidáty: bývalého pilota, který teď učí jógu, lékařku, která založila kavárnu, a programátora, který odešel na farmu. Pište do komentářů!", access: "members", daysAgo: 8 },
      { title: "Bonus: Jak vzniká jeden díl", body: "Zákulisí — od prvního e-mailu hostovi po finální mix. Ukazuju i svůj (velmi levný) mikrofon.", access: "paid", tier: 1, images: [2], daysAgo: 25 },
      { title: "Díl 86: Pekař z Excelu", body: "Martin byl finanční analytik. Teď vstává ve 3 ráno a peče kváskový chleba pro půlku Olomouce.", access: "public", daysAgo: 10 },
    ],
  },
  {
    key: "lucie",
    owner: "Lucie Benešová",
    email: "lucie@firststep.cz",
    name: "Kuchyně bez stresu",
    slug: "kuchynebezstresu",
    category: "food",
    headline: "Rychlé večeře pro unavené lidi. Recepty do 30 minut.",
    accent: "#ff7a45",
    about:
      "Jsem Lucie a vařím pro lidi, kteří po práci nemají sílu na nic složitého. Žádné exotické suroviny, žádné hodiny u plotny — jen dobré jídlo z věcí, které seženete v každém supermarketu.\n\nČlenové dostávají týdenní jídelníček s nákupním seznamem a přístup k archivu 200+ receptů.",
    links: [{ label: "Instagram", url: "https://instagram.com" }],
    popularity: 0.65,
    ageMonths: 10,
    tiers: [
      { name: "Ochutnávka", price: 4900, description: "Nové recepty každý týden.", benefits: ["Recepty jen pro členy", "Komunitní diskuze"] },
      { name: "Plný talíř", price: 12900, description: "Týdenní plánování bez přemýšlení.", benefits: ["Vše z úrovně Ochutnávka", "Týdenní jídelníček + nákupní seznam", "Archiv 200+ receptů ke stažení"] },
    ],
    posts: [
      { title: "Krémové těstoviny s houbami za 20 minut", body: "Ingredience: 300 g těstovin, 250 g žampionů, cibule, česnek, 200 ml smetany, parmazán, petržel.\n\nCibuli a česnek osmahni, přidej nakrájené houby a nech je pořádně zezlátnout. Zalij smetanou, přidej hrst parmazánu a uvařené těstoviny. Hotovo!", access: "public", images: [1], daysAgo: 1, pinned: true },
      { title: "Jídelníček na 47. týden + nákupní seznam", body: "Pondělí: kuřecí stehna s bramborami z jednoho plechu\nÚterý: čočkový dhal\nStředa: rizoto s hráškem\nČtvrtek: wrapy s cizrnou\nPátek: domácí pizza\n\nNákupní seznam najdete níže.", access: "paid", tier: 1, images: [2], daysAgo: 4 },
      { title: "5 věcí, které mám vždycky v mrazáku", body: "Hrášek, špenát, nakrájená cibule, strouhaný sýr a uvařená rýže v sáčcích. S nimi zvládnu večeři i ve dnech, kdy nemám vůbec čas nakoupit.", access: "members", images: [3], daysAgo: 12 },
      { title: "Nejlepší banánový chlebník (bez mixéru)", body: "Tři přezrálé banány, jedna miska, jedna vidlička. Recept, který zvládne i dítě.", access: "public", images: [4], daysAgo: 18 },
    ],
  },
  {
    key: "jakub",
    owner: "Jakub Novák",
    email: "jakub@firststep.cz",
    name: "Pixel Forge",
    slug: "pixelforge",
    category: "games",
    headline: "Vyvíjím pixel-art RPG „Hvozd“ a sdílím každý krok vývoje",
    accent: "#22c55e",
    about:
      "Jsem Jakub a třetí rok po večerech vyvíjím Hvozd — pixel-art RPG inspirované českými pohádkami. Na FirstStep sdílím devlogy, buildy ke stažení a hlasování o funkcích.\n\nVaše podpora mi umožnila odejít z práce na poloviční úvazek a věnovat se hře naplno.",
    links: [
      { label: "itch.io", url: "https://itch.io" },
      { label: "Discord", url: "https://discord.com" },
    ],
    popularity: 0.7,
    ageMonths: 11,
    tiers: [
      { name: "Hráč", price: 9900, description: "Sleduj vývoj zblízka.", benefits: ["Devlogy jen pro členy", "Přístup na Discord"] },
      { name: "Beta tester", price: 24900, description: "Hraj nové buildy jako první.", benefits: ["Vše z úrovně Hráč", "Měsíční build hry", "Hlasování o funkcích"] },
      { name: "Legendární hrdina", price: 79900, description: "Staň se součástí hry.", benefits: ["Vše z úrovně Beta tester", "NPC postava podle tebe", "Fyzická krabicová edice"], maxMembers: 20 },
    ],
    posts: [
      { title: "Devlog #42: Nový systém soubojů", body: "Po třech měsících jsem kompletně přepsal souboje. Místo tahového systému teď máme aktivní pauzu — a hraje se to mnohem líp. Video a podrobnosti uvnitř.", access: "members", images: [1, 2], daysAgo: 5 },
      { title: "Build 0.9.3 ke stažení", body: "Nový build obsahuje druhou kapitolu, opravy 40+ chyb a úplně nový soundtrack. Odkaz ke stažení je níže.", access: "paid", tier: 1, images: [3], daysAgo: 11 },
      { title: "Proč dělám hru podle českých pohádek", body: "Vodníci, bludičky, Polednice. Česká mytologie je neskutečně bohatá a ve hrách skoro nevyužitá. Tady je pár důvodů, proč jsem se do toho pustil.", access: "public", images: [4], daysAgo: 30, pinned: true },
      { title: "Hlasování: jakou zbraň přidat?", body: "Kosa, cep, nebo prak? Výsledek rozhodne, co přidám do další verze.", access: "paid", tier: 1, daysAgo: 16 },
    ],
  },
  {
    key: "klara",
    email: "klara@firststep.cz",
    name: "Klára Svobodová",
    slug: "klarasvobodova",
    category: "photo",
    headline: "Krajinářská fotografie z hor a severu. Presety a výpravy.",
    accent: "#0ea5e9",
    about: "Fotím hory, fjordy a ticho. Členové dostávají plné rozlišení fotek na tapety, moje Lightroom presety a jednou ročně jedeme spolu na fotovýpravu.",
    links: [{ label: "Portfolio", url: "https://example.com" }],
    popularity: 0.45,
    ageMonths: 8,
    tiers: [
      { name: "Tapety", price: 6900, description: "Každý měsíc 10 fotek v plném rozlišení.", benefits: ["Fotky v plném rozlišení", "Příběhy z cest"] },
      { name: "Fotograf", price: 19900, description: "Nauč se fotit jako já.", benefits: ["Vše z úrovně Tapety", "Lightroom presety", "Měsíční rozbor fotky"] },
    ],
    posts: [
      { title: "Lofoty v listopadu: polární záře a déšť", body: "Deset dní, devět deštivých. Ale ta jedna noc stála za to.", access: "public", images: [1, 2, 3], daysAgo: 7 },
      { title: "Tapety: listopadová kolekce", body: "10 fotek v rozlišení 6000 × 4000 px. Stahujte a užívejte!", access: "paid", images: [4], daysAgo: 14 },
      { title: "Preset „Severské ticho“", body: "Můj nejpoužívanější preset — studené stíny, teplá světla. Ke stažení pro úroveň Fotograf.", access: "paid", tier: 1, daysAgo: 22 },
    ],
  },
  {
    key: "martin",
    owner: "Martin Dvořák",
    email: "martin@firststep.cz",
    name: "Matika s Martinem",
    slug: "matikasmartinem",
    category: "education",
    headline: "Středoškolská matematika srozumitelně. Příprava k maturitě.",
    accent: "#6366f1",
    about: "Učím matematiku 15 let a věřím, že ji pochopí každý. Na YouTube jsou základy zdarma, tady najdete řešené příklady, pracovní listy a živé konzultace před maturitou.",
    links: [{ label: "YouTube", url: "https://youtube.com" }],
    popularity: 0.55,
    ageMonths: 13,
    tiers: [
      { name: "Student", price: 9900, description: "Vše, co potřebuješ k maturitě.", benefits: ["Řešené maturitní příklady", "Pracovní listy PDF"] },
      { name: "Maturant", price: 29900, description: "Osobní příprava ve skupině.", benefits: ["Vše z úrovně Student", "Živé konzultace 2× měsíčně", "Kontrola tvých řešení"] },
    ],
    posts: [
      { title: "Kvadratické rovnice: 3 triky, které vás nikdo nenaučil", body: "Diskriminant není jediná cesta. Ukážu vám Vietovy vzorce, doplnění na čtverec a odhad kořenů z grafu.", access: "public", images: [1], daysAgo: 4, pinned: true },
      { title: "Maturita 2026: řešení ukázkového testu", body: "Kompletní řešení všech 26 úloh s komentářem.", access: "paid", daysAgo: 9 },
      { title: "Pracovní list: goniometrické funkce", body: "20 příkladů od lehkých po maturitní. Řešení na konci.", access: "paid", images: [2], daysAgo: 19 },
    ],
  },
  {
    key: "eliska",
    email: "eliska@firststep.cz",
    name: "Eliška Černá",
    slug: "eliskacerna",
    category: "writing",
    headline: "Píšu fantasy sérii „Sedm věží“. Nová kapitola každý pátek.",
    accent: "#7c5cff",
    about: "Píšu fantasy pro dospělé, kteří vyrostli na Zaklínači a Pánovi prstenů. Sedm věží vychází na pokračování — každý pátek jedna kapitola. Členové čtou s předstihem a podílejí se na světě.",
    links: [],
    popularity: 0.5,
    ageMonths: 9,
    tiers: [
      { name: "Čtenář", price: 6900, description: "Čti kapitoly s týdenním předstihem.", benefits: ["Kapitoly o týden dřív", "E-kniha každého dílu"] },
      { name: "Kronikář", price: 17900, description: "Podílej se na světě Sedmi věží.", benefits: ["Vše z úrovně Čtenář", "Mapy a encyklopedie světa", "Pojmenuj vedlejší postavu"] },
    ],
    posts: [
      { title: "Kapitola 31: Pád Severní věže", body: "Kaira stála na hradbách a dívala se, jak se mlha valí z údolí. Věděla, že do rána bude všechno jinak…", access: "members", daysAgo: 2 },
      { title: "Mapa Sedmi království (nová verze)", body: "Překreslená mapa se všemi lokacemi z druhého dílu.", access: "paid", tier: 1, images: [1], daysAgo: 15 },
      { title: "Jak píšu: můj denní režim", body: "Dvě hodiny ráno, žádný telefon, hodně čaje. A občas vůbec nic.", access: "public", images: [2], daysAgo: 27 },
    ],
  },
  {
    key: "ondrej",
    email: "ondrej@firststep.cz",
    name: "Ondřej Procházka",
    slug: "ondrejprochazka",
    category: "music",
    headline: "Ambientní elektronika a samply. Nové EP každé čtvrtletí.",
    accent: "#14b8a6",
    about: "Dělám ambientní a downtempo elektroniku. Členové dostávají nevydané tracky, stemy a sample packy, které můžou volně použít ve své hudbě.",
    links: [{ label: "Bandcamp", url: "https://bandcamp.com" }],
    popularity: 0.35,
    ageMonths: 7,
    tiers: [
      { name: "Posluchač", price: 7900, description: "Nevydaná hudba a dema.", benefits: ["Nevydané tracky", "Dema a skici"] },
      { name: "Producent", price: 21900, description: "Stemy a sample packy.", benefits: ["Vše z úrovně Posluchač", "Stemy všech tracků", "Měsíční sample pack"] },
    ],
    posts: [
      { title: "Nové demo: „Mlha nad Vltavou“", body: "Ranní skica, nahraná na jeden zátah. Co říkáte?", access: "members", images: [1], daysAgo: 6 },
      { title: "Sample pack #8: Zvuky lesa", body: "120 samplů nahraných v Krkonoších. Bez licenčních omezení.", access: "paid", tier: 1, daysAgo: 21 },
      { title: "Moje studio za 15 000 Kč", body: "Nepotřebujete drahé vybavení. Tohle je celé moje studio.", access: "public", images: [2], daysAgo: 35 },
    ],
  },
  {
    key: "petra",
    owner: "Petra Veselá",
    email: "petra@firststep.cz",
    name: "Jóga s Petrou",
    slug: "jogaspetrou",
    category: "fitness",
    headline: "Jóga a mobilita pro lidi, kteří celý den sedí u počítače",
    accent: "#e11d48",
    about: "15 minut denně stačí. Moje lekce jsou krátké, bez akrobacie a zaměřené na záda, krk a boky. Členové mají přístup ke knihovně 150+ lekcí.",
    links: [],
    popularity: 0.4,
    ageMonths: 6,
    tiers: [{ name: "Praktikující", price: 14900, description: "Celá knihovna lekcí.", benefits: ["150+ video lekcí", "Týdenní plán cvičení", "Živá lekce 1× měsíčně"] }],
    posts: [
      { title: "10 minut pro bolavá záda", body: "Krátká sestava, kterou zvládnete i v kanceláři.", access: "public", images: [1], daysAgo: 3, pinned: true },
      { title: "Plán na prosinec: 31 dní mobility", body: "Každý den jedna krátká lekce. Kdo se přidá?", access: "paid", daysAgo: 1 },
    ],
  },
  {
    key: "david",
    email: "david@firststep.cz",
    name: "David Král",
    slug: "davidkral",
    category: "tech",
    headline: "Tutoriály o webovém vývoji a AI v češtině",
    accent: "#111827",
    about: "Programuju 12 let a učím webový vývoj česky a srozumitelně. Členové dostávají zdrojové kódy, kurzy a code review.",
    links: [{ label: "GitHub", url: "https://github.com" }],
    popularity: 0.6,
    ageMonths: 12,
    tiers: [
      { name: "Junior", price: 9900, description: "Zdrojové kódy a kurzy.", benefits: ["Zdrojové kódy všech videí", "Kurzy jen pro členy"] },
      { name: "Senior", price: 34900, description: "Osobní růst s mentorem.", benefits: ["Vše z úrovně Junior", "Měsíční code review", "Soukromý Discord kanál"] },
    ],
    posts: [
      { title: "Postav si vlastní aplikaci pro členství (Next.js + SQLite)", body: "Kompletní tutoriál krok za krokem: autentizace, platby, uzamčený obsah.", access: "public", images: [1], daysAgo: 5 },
      { title: "Zdrojový kód: kurz TypeScriptu, lekce 1–12", body: "Repozitář se všemi příklady.", access: "paid", daysAgo: 12 },
      { title: "Code review: vaše projekty z října", body: "Prošel jsem 14 projektů. Tady jsou nejčastější chyby.", access: "paid", tier: 1, images: [2], daysAgo: 20 },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Users                                                                */
/* ------------------------------------------------------------------ */
const FIRST = ["Jan", "Petr", "Lukáš", "Tereza", "Kateřina", "Michal", "Veronika", "Adam", "Barbora", "Filip", "Natálie", "Vojtěch", "Markéta", "Šimon", "Kristýna", "Daniel", "Zuzana", "Matěj", "Lenka", "Pavel", "Hana", "Jiří", "Simona", "Roman", "Ivana", "Radek", "Monika", "Štěpán", "Nikola", "Aneta"];
const LAST = ["Novák", "Svoboda", "Dvořák", "Černý", "Procházka", "Kučera", "Veselý", "Horák", "Němec", "Pokorný", "Marek", "Pospíšil", "Hájek", "Jelínek", "Král", "Růžička", "Beneš", "Fiala", "Sedláček", "Doležal"];
const feminine = new Set(["Tereza", "Kateřina", "Veronika", "Barbora", "Natálie", "Markéta", "Kristýna", "Zuzana", "Lenka", "Hana", "Simona", "Ivana", "Monika", "Nikola", "Aneta"]);
function surname(first: string, last: string) {
  if (!feminine.has(first)) return last;
  if (last.endsWith("ý")) return last.slice(0, -1) + "á";
  if (last.endsWith("a")) return last.slice(0, -1) + "ová";
  if (last === "Němec") return "Němcová";
  if (last === "Marek") return "Marková";
  if (last.endsWith("ek")) return last.slice(0, -2) + "ková";
  return last + "ová";
}

const userRows: (typeof s.users.$inferInsert)[] = [];
const fanId = crypto.randomUUID();
userRows.push({
  id: fanId,
  email: "fan@firststep.cz",
  name: "Jan Fanoušek",
  passwordHash,
  bio: "Miluju komiksy, podcasty a dobré jídlo.",
  createdAt: new Date(now - 300 * DAY),
});

const creatorUserIds = new Map<string, string>();
for (const c of CREATORS) {
  const id = crypto.randomUUID();
  creatorUserIds.set(c.key, id);
  userRows.push({
    id,
    email: c.email,
    name: c.owner ?? c.name,
    passwordHash,
    avatarUrl: `/seed/${c.key}-avatar.svg`,
    createdAt: new Date(now - (c.ageMonths * 30 + 10) * DAY),
  });
}

const fanIds: string[] = [];
const usedEmails = new Set(userRows.map((u) => u.email));
for (let i = 0; i < 160; i++) {
  const first = pick(FIRST);
  const last = surname(first, pick(LAST));
  let email = `${first}.${last}`
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
  let n = 1;
  while (usedEmails.has(`${email}${n > 1 ? n : ""}@example.cz`)) n++;
  email = `${email}${n > 1 ? n : ""}@example.cz`;
  usedEmails.add(email);
  const id = crypto.randomUUID();
  fanIds.push(id);
  userRows.push({ id, email, name: `${first} ${last}`, passwordHash, createdAt: new Date(now - (30 + rand() * 400) * DAY) });
}
await insertMany(s.users, userRows);

/* ------------------------------------------------------------------ */
/* Creators, tiers, posts                                               */
/* ------------------------------------------------------------------ */
const creatorIds = new Map<string, string>();
const tierIds = new Map<string, { id: string; price: number }[]>();
const postIds: { id: string; creatorKey: string; access: string; daysAgo: number }[] = [];

for (const c of CREATORS) {
  const creatorId = crypto.randomUUID();
  creatorIds.set(c.key, creatorId);
  const createdAt = new Date(now - c.ageMonths * 30 * DAY);
  await db.insert(s.creators).values({
    id: creatorId,
    userId: creatorUserIds.get(c.key)!,
    slug: c.slug,
    name: c.name,
    headline: c.headline,
    about: c.about,
    category: c.category,
    accentColor: c.accent,
    avatarUrl: `/seed/${c.key}-avatar.svg`,
    coverUrl: `/seed/${c.key}-cover.svg`,
    links: c.links,
    createdAt,
  });
  const tiers = c.tiers.map((t, i) => ({
    id: crypto.randomUUID(),
    creatorId,
    name: t.name,
    price: t.price,
    description: t.description,
    benefits: t.benefits,
    maxMembers: t.maxMembers ?? null,
    position: i,
    createdAt,
  }));
  await db.insert(s.tiers).values(tiers);
  tierIds.set(
    c.key,
    tiers.map((t) => ({ id: t.id, price: t.price })),
  );

  const posts = c.posts.map((p) => {
    const id = crypto.randomUUID();
    postIds.push({ id, creatorKey: c.key, access: p.access, daysAgo: p.daysAgo });
    const images = (p.images ?? []).map((n) => `/seed/${c.key}-post-${n}.svg`);
    const at = new Date(now - p.daysAgo * DAY - rand() * 6 * 3600_000);
    return {
      id,
      creatorId,
      title: p.title,
      body: p.body,
      access: p.access,
      minTierId: p.access === "paid" && p.tier != null ? tiers[p.tier]!.id : null,
      images,
      type: images.length ? ("image" as const) : ("text" as const),
      isPinned: !!p.pinned,
      publishedAt: at,
      createdAt: at,
      updatedAt: at,
    };
  });
  await db.insert(s.posts).values(posts);
}

/* ------------------------------------------------------------------ */
/* Memberships & payments                                               */
/* ------------------------------------------------------------------ */
const membershipRows: (typeof s.memberships.$inferInsert)[] = [];
const paymentRows: (typeof s.payments.$inferInsert)[] = [];
const membersByCreator = new Map<string, string[]>();

function addMembership(userId: string, creatorKey: string, tierIndex: number | null, joinedAt: Date, cancel = false) {
  const creatorId = creatorIds.get(creatorKey)!;
  const tier = tierIndex == null ? null : tierIds.get(creatorKey)![tierIndex]!;
  const id = crypto.randomUUID();
  let periodEnd: Date | null = null;
  if (tier) {
    let at = new Date(joinedAt);
    while (at.getTime() <= now) {
      paymentRows.push({
        userId,
        creatorId,
        membershipId: id,
        tierId: tier.id,
        amount: tier.price,
        fee: Math.round((tier.price * FEE) / 100),
        provider: "demo",
        createdAt: at,
      });
      at = addMonths(at, 1);
    }
    periodEnd = at;
  }
  membershipRows.push({
    id,
    userId,
    creatorId,
    tierId: tier?.id ?? null,
    status: "active",
    cancelAtPeriodEnd: cancel,
    currentPeriodEnd: periodEnd,
    provider: tier ? "demo" : null,
    createdAt: joinedAt,
    updatedAt: joinedAt,
  });
  membersByCreator.set(creatorKey, [...(membersByCreator.get(creatorKey) ?? []), userId]);
}

// the demo fan
addMembership(fanId, "anna", 1, new Date(now - 140 * DAY));
addMembership(fanId, "tomas", null, new Date(now - 90 * DAY));
addMembership(fanId, "lucie", 0, new Date(now - 60 * DAY));
addMembership(fanId, "jakub", 1, new Date(now - 45 * DAY));

for (const c of CREATORS) {
  const target = Math.round(fanIds.length * c.popularity * 0.75);
  const shuffled = [...fanIds].sort(() => rand() - 0.5).slice(0, target);
  const tiers = tierIds.get(c.key)!;
  shuffled.forEach((userId) => {
    // growth curve: more members joined recently
    const age = Math.pow(rand(), 1.6) * c.ageMonths * 30;
    const joinedAt = new Date(now - age * DAY - rand() * DAY);
    const roll = rand();
    let tierIndex: number | null;
    if (roll < 0.22) tierIndex = null;
    else if (tiers.length === 1) tierIndex = 0;
    else if (roll < 0.62) tierIndex = 0;
    else if (roll < 0.92 || tiers.length === 2) tierIndex = Math.min(1, tiers.length - 1);
    else tierIndex = tiers.length - 1;
    // respect tier limits
    const limited = CREATORS.find((x) => x.key === c.key)!.tiers[tierIndex ?? 0]?.maxMembers;
    if (tierIndex != null && limited) {
      const taken = membershipRows.filter((m) => m.tierId === tiers[tierIndex!]!.id).length;
      if (taken >= limited) tierIndex = 0;
    }
    addMembership(userId, c.key, tierIndex, joinedAt, tierIndex != null && rand() < 0.06);
  });
}
await insertMany(s.memberships, membershipRows);
await insertMany(s.payments, paymentRows, 300);

/* ------------------------------------------------------------------ */
/* Likes, comments, messages, notifications                            */
/* ------------------------------------------------------------------ */
const COMMENTS = [
  "Tohle je úžasné, díky! 🙌",
  "Přesně tohle jsem potřeboval(a) slyšet.",
  "Nemůžu se dočkat dalšího dílu!",
  "Wow, ta práce se světlem je neskutečná.",
  "Díky za inspiraci, hned to zkusím.",
  "Jsem rád(a), že tě můžu podporovat ❤️",
  "Super, sdílím s kamarády.",
  "Tohle mi zlepšilo den.",
  "Můžeš prosím ukázat víc ze zákulisí?",
  "Konečně! Čekal(a) jsem na to celý týden.",
];
const likeRows: (typeof s.postLikes.$inferInsert)[] = [];
const commentRows: (typeof s.comments.$inferInsert)[] = [];
for (const p of postIds) {
  const members = membersByCreator.get(p.creatorKey) ?? [];
  const likers = [...members].sort(() => rand() - 0.5).slice(0, Math.floor(members.length * (0.15 + rand() * 0.45)));
  for (const u of likers) likeRows.push({ postId: p.id, userId: u, createdAt: new Date(now - p.daysAgo * DAY + rand() * DAY) });
  const commenters = [...members].sort(() => rand() - 0.5).slice(0, Math.floor(rand() * 5));
  for (const u of commenters) {
    commentRows.push({
      postId: p.id,
      userId: u,
      body: pick(COMMENTS),
      createdAt: new Date(now - p.daysAgo * DAY + rand() * DAY * Math.min(p.daysAgo, 2)),
    });
  }
}
await insertMany(s.postLikes, likeRows, 300);
await insertMany(s.comments, commentRows);

const annaUser = creatorUserIds.get("anna")!;
await db.insert(s.messages).values([
  { senderId: fanId, recipientId: annaUser, body: "Ahoj Anno! Strašně se mi líbí poslední kapitola. Budou někdy i fyzické knížky?", createdAt: new Date(now - 3 * DAY), readAt: new Date(now - 3 * DAY + 3600_000) },
  { senderId: annaUser, recipientId: fanId, body: "Ahoj Honzo, moc děkuju! 😊 Ano, na jaře chystám crowdfunding na první svazek. Členové se o něm dozví jako první.", createdAt: new Date(now - 3 * DAY + 4000_000), readAt: new Date(now - 2 * DAY) },
  { senderId: fanId, recipientId: annaUser, body: "Paráda, už se těším! Kdyby bylo potřeba pomoct se šířením, dej vědět.", createdAt: new Date(now - 2 * DAY) },
]);

const sampleFans = (membersByCreator.get("anna") ?? []).filter((id) => id !== fanId).slice(0, 6);
await db.insert(s.notifications).values([
  ...sampleFans.slice(0, 4).map((actorId, i) => ({
    userId: annaUser,
    actorId,
    type: "new_member" as const,
    title: "Nový člen v úrovni Skicář",
    body: "199 Kč měsíčně",
    href: "/studio/members",
    createdAt: new Date(now - (i + 1) * 5 * 3600_000),
  })),
  {
    userId: annaUser,
    actorId: sampleFans[4] ?? null,
    type: "new_comment" as const,
    title: "Nový komentář u „Kapitola 12, strana 4 — Ztracené klíče“",
    body: "Nemůžu se dočkat dalšího dílu!",
    href: "/studio",
    createdAt: new Date(now - 26 * 3600_000),
  },
  {
    userId: annaUser,
    actorId: fanId,
    type: "new_message" as const,
    title: "Nová zpráva od Jan Fanoušek",
    body: "Paráda, už se těším!",
    href: `/messages/${fanId}`,
    createdAt: new Date(now - 2 * DAY),
  },
  {
    userId: fanId,
    actorId: annaUser,
    type: "new_post" as const,
    title: "Anna Kovářová přidal(a) nový příspěvek",
    body: "Kapitola 12, strana 4 — Ztracené klíče",
    href: "/annakovarova",
    createdAt: new Date(now - 2 * DAY),
  },
]);

console.log(
  `✓ Seed hotový: ${userRows.length} uživatelů, ${CREATORS.length} tvůrců, ${postIds.length} příspěvků, ${membershipRows.length} členství, ${paymentRows.length} plateb, ${likeRows.length} lajků, ${commentRows.length} komentářů`,
);
console.log("  Demo účty (heslo: heslo1234): fan@firststep.cz · anna@firststep.cz");
client.close();
