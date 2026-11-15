# FirstStep

Webová aplikace, ve které uživatelé **sbírají skutečné peníze za „první kroky“ u partnerů**: založení účtu v bance, přechod k jinému dodavateli energie, nový tarif, pojištění, první nákup, předplatné aplikace… Partner zaplatí provizi za nového zákazníka a aplikace se o ni podělí s uživatelem. Princip je podobný aplikacím jako Patron GO.

## Jak to funguje pro uživatele

1. **Vybere si nabídku.** U každé vidí odměnu, kroky ke splnění, náročnost, čas a obvyklou dobu ověření.
2. **Klikne na „Začít“.** Přes sledovací odkaz `/go/:id` se mu u partnera otevře stránka s unikátním `click_id`.
3. **Splní podmínky a potvrdí to.** Případně nahraje snímek obrazovky jako důkaz.
4. **Ověření.** Splnění potvrdí admin ručně, nebo partner automaticky přes postback API.
5. **Odměna v peněžence.** Odtud si ji pošle na bankovní účet (od minimální částky).

Navíc je tu **pozvání přátel** (bonus pro oba po první splněné výzvě), **denní bonus** se sérií 7 dní a oznámení o každé změně.

## Funkce

**Uživatel**
- registrace / přihlášení, kód pozvánky v odkazu (`/signup?ref=KOD`)
- přehled: zůstatek, čekající odměny, denní bonus, kolik ještě může získat, rozpracované výzvy, doporučení
- nabídky s kategoriemi (banky, investice, energie, tarify, pojištění, nákupy, aplikace), vyhledáváním a řazením
- detail nabídky s kroky, podmínkami a časovou osou stavu (rozpracováno → ověřujeme → vyplaceno / zamítnuto)
- moje výzvy podle stavu, opětovné odeslání zamítnuté výzvy
- peněženka: pohyby, výběr na účet (validace českého čísla účtu i IBAN), historie výběrů
- pozvi přátele: odkaz, sdílení, přehled pozvaných
- oznámení, nastavení (profil, účet pro výplaty, heslo, smazání účtu), světlý/tmavý režim, mobilní navigace

**Administrace** (`/admin`)
- přehled: fronta ke schválení, výplaty ke zpracování, zůstatky uživatelů, vyplacené odměny, nejúspěšnější nabídky
- schvalování výzev s náhledem důkazu, zamítnutí s důvodem (rychlé předvolby)
- výplaty: kopírování čísla účtu, „Peníze odeslány“, zamítnutí s vrácením peněz do peněženky
- správa nabídek (odkaz s `{click_id}`, odměna, kroky, podmínky, platnost, doporučení, vyžadovat důkaz)
- správa partnerů (logo nebo barevný monogram)
- uživatelé: zůstatky, ruční úprava zůstatku, přidělení role admin

**Peníze** se vedou jako neměnný účetní deník (`transactions`): zůstatek je součet pohybů. Odměna za výzvu se díky unikátnímu `claim_id` připíše vždy jen jednou, i když postback přijde opakovaně. Výběr peníze rovnou rezervuje a zamítnutý výběr je vrátí.

## Spuštění

Potřebuješ Node.js 20.9+.

```bash
git clone https://github.com/sajmyajtak/firststep-app.git
cd firststep-app
npm install
cp .env.example .env
npm run setup      # migrace + demo data
npm run dev        # http://localhost:3000
```

Demo účty (heslo `heslo1234`):

| Účet | Role |
| --- | --- |
| `demo@firststep.cz` | uživatel s odměnami, čekající výzvou, zamítnutou výzvou a pozvanými přáteli |
| `admin@firststep.cz` | administrátor |

> Partneři a nabídky v demo datech jsou **smyšlené**. Před spuštěním je v administraci nahraď skutečnými partnery a affiliate odkazy.
> `npm run db:seed` / `npm run db:reset` **smaže všechna data**.

Další příkazy:

```bash
npm run build && npm start   # produkční build
npm run typecheck            # kontrola typů
npm run db:generate          # nová migrace po změně src/lib/db/schema.ts
npm run db:studio            # prohlížení databáze
```

## Napojení na partnery (postback)

U nabídky zadej odkaz partnera s proměnnou `{click_id}`, např. `https://partner.cz/registrace?subid={click_id}`. Partner nebo affiliate síť pak při potvrzení konverze zavolá:

```
GET /api/postback?click_id=…&status=approved&secret=POSTBACK_SECRET
```

- `status`: `approved` připíše odměnu, `rejected` výzvu zamítne (důvod jde poslat jako `reason`), `pending` ji označí jako ověřovanou
- funguje i `POST` (form nebo JSON) a secret lze poslat v hlavičce `x-postback-secret`
- nastav `POSTBACK_SECRET` v `.env` na dlouhý náhodný řetězec

## Konfigurace (`.env`)

| Proměnná | Význam |
| --- | --- |
| `DATABASE_URL` | `file:./data/app.db` lokálně, `libsql://…` pro Turso |
| `APP_URL` | veřejná adresa (odkazy pozvánek, secure cookie) |
| `MIN_PAYOUT_CZK` | minimální výběr (výchozí 200 Kč) |
| `REFERRAL_BONUS_CZK` | bonus za pozvání pro každého z dvojice (výchozí 100 Kč) |
| `POSTBACK_SECRET` | klíč pro automatické potvrzování od partnerů |
| `UPLOAD_DIR` | složka pro nahrané důkazy a loga |

Částky denního bonusu jsou v `src/lib/constants.ts` (`DAILY_BONUS_SCHEDULE`).

## Technologie

Next.js 16 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS 4, Drizzle ORM + SQLite/libSQL, Zod.

## Nasazení

- **Databáze:** na serveru s trvalým diskem (VPS, Docker, Railway, Fly.io) stačí SQLite soubor. Pro serverless hosting (Vercel, Netlify) použij Turso.
- **Nahrané soubory** se ukládají na disk (`UPLOAD_DIR`). Na serverless hostingu je potřeba objektové úložiště (S3, R2…).

## Co v produkci ještě chybí

- **Výplaty:** zatím se posílají ručně převodem a admin je jen označí. Automatizace by šla přes API banky.
- **Analýza plateb:** napojení na bankovní účet uživatele (PSD2 / open banking) pro „analýzu plateb a úspor“. Vyžaduje licenci nebo agregátora.
- **Účet uživatele:** ověření e-mailu a reset hesla (potřebují e-mailovou službu).
- **Zabezpečení:** omezení počtu pokusů o přihlášení a ochrana proti vícenásobným účtům.
- **Právo:** podmínky a GDPR text zkontrolované právníkem.
