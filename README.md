# FirstStep

Aplikace, ve které si lidé **zakládají účty přes doporučení a berou si za to bonus**. Nejčastěji banky, ale stejně funguje všechno s programem „doporuč a získej“: brokeři a krypto, jízdy a jídlo domů, ubytování, eSIM, tarify, energie, aplikace. U každého programu je jasně vidět **bonus od služby** (ten pošle přímo banka/služba), **bonus od nás** (přistane v peněžence, je-li), oficiální **doporučovací kód** nebo odkaz a **kódy od komunity**. K tomu **hlídá výdaje** z nahraného výpisu a posílá tipy. Princip, stavba stránek i funkce vychází z aplikace Patron GO (prostudované nástrojem [Craft Anything](#jak-byla-aplikace-prostudovana-craft-anything)). Značka, texty, barvy a obrázky jsou vlastní.

## Funkce

**Pro uživatele**
- **Přehled** jako v mobilní appce: peněženka, úroveň (LVL), aktivace peněženky s bonusem a záložky **Ušetřit / Chránit se / Vydělat** s tipy a nabídkami. Tlačítkem „Nezajímá mě“ se nabídka skryje.
- **Moje platby**: nahraješ CSV výpis z internetového bankovnictví (nebo vyzkoušíš ukázková data). Aplikace platby roztřídí do kategorií, najde pravidelné platby i zdražení a z toho vytvoří tipy s odpovídající nabídkou. Data jdou kdykoli smazat.
- **Bonusy za doporučení**: programy v 9 kategoriích (banky, investice a krypto, doprava a jídlo, cestování, energie, tarify, pojištění, nákupy, aplikace), hledání a řazení podle celkového bonusu. Detail programu ukazuje rozpad bonusu (od služby + od nás), oficiální doporučovací kód ke zkopírování, odkaz s doporučením, kroky, podmínky a časovou osu stavu.
- **Kódy od komunity**: u programů, kde to podmínky dovolují, sdílí lidé svoje vlastní kódy. Nováček dostane kód v rotaci (nejméně použitý jako první), majitel kódu dostane zprávu, nefunkční kód jde jedním klikem nahlásit (po 3 nahlášeních se skryje) a hned přijde další.
- **Moje kódy**: přidání vlastních kódů/odkazů, kolikrát je dostali nováčci, odebrání. **Navrhni program**: služby, které v katalogu chybí, jdou adminovi.
- **Zprávy** od asistenta: tipy z plateb, nové výzvy, schválené odměny, výplaty.
- **Peněženka** (účetní deník, výběr na účet s kontrolou čísla účtu / IBAN), **pozvánky** s QR kódem (bonus pro oba), **denní bonus** se 7denní sérií a **úrovně** podle splněných výzev.
- Podpora (FAQ, jak na to, ochrana údajů), světlý i tmavý režim. Aplikace jde přidat na plochu telefonu (PWA).

**Administrace** (`/admin`): schvalování výzev s náhledem důkazu, výplaty, programy (bonus od služby, bonus od nás, kód, povolení kódů od komunity), **kódy a návrhy** (moderace kódů, vyřizování navržených programů), partneři a uživatelé. Nový zveřejněný program se pošle všem uživatelům do Zpráv. Partneři můžou potvrzovat konverze automaticky přes postback.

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

Demo účty (heslo `heslo1234`): `demo@firststep.cz` (uživatel s odměnami, nahraným výpisem a pozvanými přáteli) a `admin@firststep.cz` (administrátor).

> Partneři a programy v demo datech jsou **smyšlení**: v administraci je nahraď skutečnými programy, jejich oficiálními podmínkami, kódy a odkazy. Kódy od komunity zapínej jen tam, kde podmínky služby sdílení kódů dovolují.
> `npm run db:reset` smaže a znovu naplní lokální databázi. Běžící `npm run dev` / `npm start` a MCP servery pak restartuj, jinak drží starý soubor.

## CLI a MCP server

Stejně jako Craft Anything má FirstStep každou funkci jako **příkaz v terminálu i jako MCP nástroj** pro AI agenty (37 nástrojů: programy, kódy od komunity a návrhy, partneři, výzvy, výplaty, uživatelé, peněženky, analýza plateb).

```bash
node bin/firststep.mjs commands                          # všechny nástroje
node bin/firststep.mjs doctor                            # kontrola instalace
node bin/firststep.mjs stats-show                        # co je potřeba vyřídit
node bin/firststep.mjs claims-list --status submitted    # výzvy ke schválení
node bin/firststep.mjs claim-approve --claim <id nebo click_id>
node bin/firststep.mjs offer-create --help               # parametry nástroje
node bin/firststep.mjs codes-list --status hidden        # nahlášené kódy od komunity
node bin/firststep.mjs suggestions-list --status new     # navržené programy
node bin/firststep.mjs statement-import --user demo@firststep.cz --demo
node bin/firststep.mjs mcp                               # MCP server (stdio)
```

(`npm i -g .` přidá příkaz `firststep`, pak stačí psát `firststep commands`.)

**Připojení k AI agentovi:**
- **Claude Code**: v repozitáři je `.mcp.json`. Po otevření projektu se server `firststep` připojí sám. Skill pro agenta je v `.claude/skills/firststep/SKILL.md`.
- **Claude Desktop / Cursor**: spusť `node bin/firststep.mjs setup --client claude-desktop --dry-run` (případně `cursor`). Ukáže, co zapíše, a s `--yes` to zapíše. Pak aplikaci restartuj.
- `npm run test:mcp` spustí server jako MCP klient a ověří, že nástroje odpovídají.

## Jak byla aplikace prostudována (Craft Anything)

[Craft Anything](https://github.com/storytold/craft-anything) je open-source nástroj v Rustu: prostuduje existující web nebo aplikaci a podle toho pomůže postavit vlastní verzi. Má vlastní CLI, MCP server (300+ nástrojů) a skill pro Claude Code.

Instalace na tvém počítači (potřebuješ Rust 1.97+ nebo hotový balíček z [Releases](https://github.com/storytold/craft-anything/releases)):

```bash
git clone https://github.com/storytold/craft-anything && cd craft-anything
cargo install --path apps/craft-anything-cli
craft-anything-cli doctor
craft-anything-cli setup --client claude_code --dry-run   # ukáže plán
craft-anything-cli setup --client claude_code --yes       # zapíše MCP + skill
```

Pro všechny nástroje přidej v konfiguraci Claude Code k `craft-anything` argument `--all-tools`. Otevírání webu a klikání po něm (`web_site_open`, `web_page_states_capture`) spouští kód cizí stránky, proto se Craft Anything ptá na souhlas: odsouhlasíš ho v jeho aplikaci, nebo vypneš „ask_before_running“ v nastavení.

Postup podle jeho skillu: zadání → plán → zachycení úvodní stránky na šířce 1440 a 390 px (sekce, design, funkce) → zjištění a otevřené otázky → přestavba → porovnání snímků (`web_pixels_compare`). Převzala se stavba a funkce (tmavý hero s náhledem aplikace, pás partnerů, čísla, dlaždice výzev, pozvánky s QR, FAQ; v aplikaci peněženka, aktivace s bonusem, Ušetřit / Chránit se / Vydělat, úrovně, zprávy). Logo, název, texty, obrázky a přesné barvy originálu převzaty nebyly.

## Napojení na partnery (postback)

U nabídky zadej odkaz partnera s `{click_id}`, např. `https://partner.cz/registrace?subid={click_id}`. Partner při potvrzení zavolá:

```
GET /api/postback?click_id=…&status=approved&secret=POSTBACK_SECRET
```

`status`: `approved` připíše odměnu (vždy jen jednou), `rejected` zamítne (s `reason`), `pending` označí jako ověřovanou. Funguje i `POST` a hlavička `x-postback-secret`.

## Konfigurace (`.env`)

| Proměnná | Význam |
| --- | --- |
| `DATABASE_URL` | `file:./data/app.db` lokálně, `libsql://…` pro Turso |
| `APP_URL` | veřejná adresa (odkazy pozvánek, QR kódy, cookies) |
| `MIN_PAYOUT_CZK` | minimální výběr (200 Kč) |
| `REFERRAL_BONUS_CZK` | bonus za pozvání pro každého z dvojice (100 Kč) |
| `WALLET_ACTIVATION_BONUS_CZK` | bonus za aktivaci peněženky (50 Kč) |
| `POSTBACK_SECRET` | klíč pro automatické potvrzování od partnerů |
| `UPLOAD_DIR` | složka pro nahrané důkazy a loga |

## Technologie

Next.js 16, React 19, TypeScript, Tailwind CSS 4, Drizzle ORM + SQLite/libSQL, Zod, MCP TypeScript SDK, písmo DM Sans (OFL).

## Co v produkci ještě chybí

- **Přímé napojení banky (PSD2):** vyžaduje licenci nebo licencovaného poskytovatele. Do té doby funguje import CSV.
- **Výplaty:** zatím ručně převodem, admin je jen označí jako odeslané.
- **Účty:** ověření e-mailu, reset hesla, omezení pokusů o přihlášení, jazykové verze.
- **Hosting a právo:** úložiště souborů v cloudu na serverless hostingu, podmínky a GDPR zkontrolované právníkem.
