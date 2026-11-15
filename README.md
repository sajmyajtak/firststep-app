# FirstStep

Fullstack platforma pro členskou podporu tvůrců (na principu Patreonu): fanoušci platí tvůrcům měsíční členství a za to získávají exkluzivní obsah, přímý kontakt a komunitu.

## Co aplikace umí

**Pro fanoušky**
- registrace / přihlášení (vlastní session v DB, bcrypt, httpOnly cookie)
- objevování tvůrců — vyhledávání, kategorie, řazení podle popularity / novosti
- stránka tvůrce — úvodní obrázek, členské úrovně, příspěvky, „O tvůrci“, odkazy
- členství zdarma (sledování) nebo placené úrovně; změna úrovně, zrušení ke konci období, obnovení
- osobní feed z odebíraných tvůrců, filtr „Odemčené“
- uzamčený obsah — text ani obrázky zamčených příspěvků se neposílají do prohlížeče
- lajky (optimistické UI), komentáře, sdílení
- soukromé zprávy s tvůrci, oznámení (nový člen, komentář, lajk, příspěvek, zpráva)
- přehled členství a historie plateb, nastavení profilu, změna hesla, smazání účtu

**Pro tvůrce (Studio)**
- onboarding s živým náhledem a volitelnými doporučenými úrovněmi
- dashboard: MRR, čistý příjem, platící / noví členové, graf příjmů za 12 měsíců, členové podle úrovní, nové komentáře, nejúspěšnější příspěvky
- editor příspěvků: text, více obrázků (upload), YouTube/Vimeo video, viditelnost (veřejné / členové / od úrovně X), připnutí, plánované publikování
- správa úrovní: cena, benefity, limit míst, obrázek, archivace, živý náhled
- seznam členů s filtry a vyhledáváním, export do CSV
- přehled příjmů po měsících a jednotlivé platby (poplatek platformy je konfigurovatelný)
- úprava stránky: avatar, cover, barva stránky, adresa, popis, odkazy, publikace

**UI/UX**: světlý i tmavý režim (bez probliknutí), responzivní layout se spodní navigací na mobilu, toasty, skeletony, animace s ohledem na `prefers-reduced-motion`, čeština včetně skloňování a formátování Kč.

## Technologie

- **Next.js 16** (App Router, Server Components, Server Actions, Turbopack), **React 19**, TypeScript
- **Tailwind CSS 4**, Geist font, lucide ikony, sonner toasty
- **Drizzle ORM** + **SQLite / libSQL** (lokálně soubor, v produkci např. Turso)
- **Stripe** předplatné (Checkout + webhooky) — bez klíčů běží **demo režim plateb**
- Zod validace

## Rychlý start

Potřebuješ Node.js 20.9+.

```bash
npm install
cp .env.example .env
npm run setup      # migrace + demo data
npm run dev        # http://localhost:3000
```

Demo účty (heslo `heslo1234`):

| Účet | Role |
| --- | --- |
| `fan@firststep.cz` | fanoušek se 4 členstvími |
| `anna@firststep.cz` | tvůrkyně s ~120 členy a 12 měsíci historie plateb |

Další užitečné příkazy:

```bash
npm run build && npm start   # produkční build
npm run typecheck            # kontrola typů
npm run db:reset             # smaže lokální DB a znovu ji naplní demo daty
npm run db:generate          # vygeneruje migraci po změně src/lib/db/schema.ts
npm run db:studio            # Drizzle Studio pro prohlížení dat
```

> `npm run db:seed` **smaže všechna data** v databázi a nahradí je demo daty.

## Platby

Bez `STRIPE_SECRET_KEY` aplikace běží v **demo režimu**: checkout jen potvrdí členství, platby se zapíšou jako simulované a měsíční obnovy se dopočítají při otevření Studia / Mých členství. Nic se neúčtuje a v UI je to jasně označené.

Pro skutečné platby přes Stripe:

1. do `.env` doplň `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` a `APP_URL`
2. lokálně přeposílej webhooky přes Stripe CLI:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
3. v produkci nastav webhook na `https://<tvoje-domena>/api/stripe/webhook` s událostmi
   `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, `customer.subscription.deleted`

Členství se aktivuje až po webhooku `checkout.session.completed`. Stripe integrace je napsaná a typově zkontrolovaná, ale nebyla otestovaná proti skutečnému Stripe účtu — před ostrým provozem ji projdi v testovacím režimu Stripe.

## Nasazení

- **Databáze**: lokální SQLite soubor funguje na serveru s trvalým diskem (VPS, Docker s volume, Railway, Fly.io). Pro serverless (Vercel, Netlify) použij Turso: `DATABASE_URL=libsql://…` a `DATABASE_AUTH_TOKEN`, pak `npm run db:migrate`.
- **Nahrané soubory** se ukládají do `UPLOAD_DIR` (výchozí `./data/uploads`) a servírují přes `/api/files/…`. Na serverless hostingu disk nepřežije restart — tam je potřeba vyměnit `src/app/api/upload/route.ts` za objektové úložiště (S3, R2, Vercel Blob).
- Nastav `APP_URL` na veřejnou adresu (kvůli přesměrování ze Stripe a `secure` cookie).

## Struktura

```
src/
  actions/          server actions (auth, studio, členství, komentáře, zprávy, nastavení)
  app/
    (auth)/         přihlášení a registrace
    (site)/         veřejná část: landing, objevuj, feed, stránka tvůrce /[slug],
                    příspěvek, checkout, členství, zprávy, oznámení, nastavení, onboarding
    (studio)/studio dashboard tvůrce: přehled, příspěvky, úrovně, členové, příjmy, stránka
    api/            upload a servírování souborů, Stripe webhook
  components/       UI primitiva, layout, obsah (karty, příspěvky), formuláře, studio
  lib/
    db/             Drizzle schéma a klient
    access.ts       pravidla přístupu k příspěvkům
    auth.ts         session, getCurrentUser / requireUser / requireCreator
    payments.ts     životní cyklus členství, demo platby, Stripe
    queries.ts      čtecí dotazy (příspěvky, tvůrci, úrovně)
drizzle/            SQL migrace
scripts/            migrate, seed, reset, generate-art (SVG ilustrace pro demo data)
```

## Co zatím chybí

Rozumné další kroky před ostrým provozem: ověření e-mailu a reset hesla (potřebují e-mailovou službu), rate limiting přihlášení, úložiště souborů v cloudu, rozeslání oznámení u plánovaných příspěvků v okamžiku publikace, zrušení Stripe předplatných při smazání účtu a výplaty tvůrcům (Stripe Connect).
