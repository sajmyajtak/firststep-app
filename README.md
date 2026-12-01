# FirstStep

Aplikace, ve které lidé **sbírají skutečné peníze za „první kroky“ u partnerů**: založení účtu v bance, přechod k jinému dodavateli energie, nový tarif, pojištění, první nákup, předplatné aplikace… K tomu **hlídá výdaje** z nahraného výpisu a posílá tipy, kde ušetřit. Princip, stavba stránek i funkce vychází z aplikace Patron GO (prostudované nástrojem [Craft Anything](#jak-byla-aplikace-prostudovana-craft-anything)). Značka, texty, barvy a obrázky jsou vlastní.

## Funkce

**Pro uživatele**
- **Přehled** jako v mobilní appce: peněženka, úroveň (LVL), aktivace peněženky s bonusem a záložky **Ušetřit / Chránit se / Vydělat** s tipy a nabídkami. Tlačítkem „Nezajímá mě“ se nabídka skryje.
- **Moje platby**: nahraješ CSV výpis z internetového bankovnictví (nebo vyzkoušíš ukázková data). Aplikace platby roztřídí do kategorií, najde pravidelné platby i zdražení a z toho vytvoří tipy s odpovídající nabídkou. Data jdou kdykoli smazat.
- **Nabídky** s odměnou: kategorie, hledání, řazení. Detail nabídky obsahuje kroky, podmínky a časovou osu stavu (rozpracováno → ověřujeme → vyplaceno).
- **Zprávy** od asistenta: tipy z plateb, nové výzvy, schválené odměny, výplaty.
- **Peněženka** (účetní deník, výběr na účet s kontrolou čísla účtu / IBAN), **pozvánky** s QR kódem (bonus pro oba), **denní bonus** se 7denní sérií a **úrovně** podle splněných výzev.
- Podpora (FAQ, jak na to, ochrana údajů), světlý i tmavý režim. Aplikace jde přidat na plochu telefonu (PWA).

**Administrace** (`/admin`): schvalování výzev s náhledem důkazu, výplaty, nabídky, partneři a uživatelé. Nová zveřejněná nabídka se pošle všem uživatelům do Zpráv. Partneři můžou potvrzovat konverze automaticky přes postback.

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

> Partneři a nabídky v demo datech jsou **smyšlení**: v administraci je nahraď skutečnými a jejich affiliate odkazy.
> `npm run db:reset` smaže a znovu naplní lokální databázi. Běžící `npm run dev` / `npm start` a MCP servery pak restartuj, jinak drží starý soubor.

## CLI a MCP server

Stejně jako Craft Anything má FirstStep každou funkci jako **příkaz v terminálu i jako MCP nástroj** pro AI agenty (31 nástrojů: nabídky, partneři, výzvy, výplaty, uživatelé, peněženky, analýza plateb).

```bash
node bin/firststep.mjs commands                          # všechny nástroje
node bin/firststep.mjs doctor                            # kontrola instalace
node bin/firststep.mjs stats-show                        # co je potřeba vyřídit
node bin/firststep.mjs claims-list --status submitted    # výzvy ke schválení
node bin/firststep.mjs claim-approve --claim <id nebo click_id>
node bin/firststep.mjs offer-create --help               # parametry nástroje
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
