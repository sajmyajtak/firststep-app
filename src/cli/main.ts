/**
 * FirstStep on the command line: every tool, the MCP server, setup and doctor.
 *
 *   firststep commands                 every tool, by group
 *   firststep <tool> --param value     run one tool (dashes or underscores)
 *   firststep <tool> --help            parameters of a tool
 *   firststep mcp                      serve all tools to an MCP client over stdio
 *   firststep setup --client …         connect Claude Code / Claude Desktop / Cursor
 *   firststep doctor                   check the installation
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { baseType, parseArgs } from "./args";

z.config(z.locales.cs());

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const VERSION = (JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8")) as { version: string }).version;

const out = (v: unknown) => process.stdout.write((typeof v === "string" ? v : JSON.stringify(v, null, 2)) + "\n");
const err = (v: string) => process.stderr.write(v + "\n");

function usage() {
  out(`FirstStep CLI ${VERSION}

Použití:
  firststep commands [--json]          seznam všech nástrojů
  firststep <nástroj> [--parametr …]   spustí nástroj (např. firststep offers-list --category banks)
  firststep <nástroj> --help           parametry nástroje
  firststep mcp                        MCP server (stdio) se všemi nástroji
  firststep setup [--client claude-code|claude-desktop|cursor] [--dry-run] [--yes]
  firststep doctor                     kontrola instalace
  firststep db-migrate                 spustí migrace databáze
  firststep db-seed --yes              SMAŽE data a nahraje demo data

Parametry lze předat i najednou: --json '{"offer":"…","active":false}'`);
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === "help" || cmd === "--help" || cmd === "-h") return usage();
  if (cmd === "--version" || cmd === "-V") return out(VERSION);

  if (cmd === "mcp") {
    const { serveMcp } = await import("./mcp");
    await serveMcp(VERSION);
    return;
  }

  if (cmd === "setup") {
    const { CLIENTS, apply, plan } = await import("./setup");
    const clientIdx = rest.indexOf("--client");
    const chosen = clientIdx >= 0 ? rest[clientIdx + 1] : undefined;
    const clients = chosen ? CLIENTS.filter((c) => c === chosen) : CLIENTS;
    if (chosen && clients.length === 0) throw new Error(`Neznámý klient „${chosen}“. Možnosti: ${CLIENTS.join(", ")}`);
    const plans = clients.map((c) => plan(c, ROOT));
    out({ plan: plans });
    if (rest.includes("--yes") && !rest.includes("--dry-run")) {
      for (const p of plans) apply(p);
      out(`✓ Zapsáno do: ${plans.map((p) => p.file).join(", ")}`);
    } else {
      out("Nic nezapsáno. Pro zápis spusť znovu s --yes (např. firststep setup --client claude-code --yes).");
    }
    return;
  }

  if (cmd === "db-migrate") {
    const { migrate } = await import("drizzle-orm/libsql/migrator");
    const { mkdirSync } = await import("node:fs");
    mkdirSync(path.join(ROOT, "data"), { recursive: true });
    const { db, client } = await import("../lib/db");
    await migrate(db, { migrationsFolder: path.join(ROOT, "drizzle") });
    client.close();
    return out("✓ Migrace proběhly");
  }

  if (cmd === "db-seed") {
    if (!rest.includes("--yes")) throw new Error("db-seed smaže všechna data. Potvrď přidáním --yes.");
    await import("../../scripts/seed");
    return;
  }

  const { TOOLS, GROUP_LABEL, ToolError, findTool } = await import("./tools");

  if (cmd === "commands") {
    if (rest.includes("--json")) {
      return out(TOOLS.map((t) => ({ name: t.name, cli: t.name.replace(/_/g, "-"), group: t.group, title: t.title, description: t.description })));
    }
    const groups = [...new Set(TOOLS.map((t) => t.group))];
    const lines = [`${TOOLS.length} nástrojů. Každý je CLI příkaz i MCP nástroj.`, ""];
    for (const g of groups) {
      lines.push(`${GROUP_LABEL[g] ?? g}`);
      for (const t of TOOLS.filter((x) => x.group === g)) {
        lines.push(`  ${t.name.replace(/_/g, "-").padEnd(22)} ${t.title}${t.destructive ? "  [mazání]" : ""}`);
      }
      lines.push("");
    }
    lines.push("Nápověda k nástroji: firststep <nástroj> --help");
    return out(lines.join("\n"));
  }

  const name = cmd === "doctor" ? "system_doctor" : cmd;
  const tool = findTool(name);
  if (!tool) {
    err(`Neznámý příkaz „${cmd}“. Seznam: firststep commands`);
    process.exitCode = 2;
    return;
  }

  if (rest.includes("--help") || rest.includes("-h")) {
    const lines = [`${tool.name.replace(/_/g, "-")} — ${tool.title}`, tool.description, ""];
    const entries = Object.entries(tool.input);
    if (entries.length === 0) lines.push("Bez parametrů.");
    for (const [k, schema] of entries) {
      const b = baseType(schema as z.ZodType);
      const kind = b.values ? b.values.join("|") : b.type;
      lines.push(`  --${k.replace(/_/g, "-").padEnd(18)} ${kind.padEnd(10)} ${b.optional ? "" : "(povinné) "}${b.description ?? ""}`);
    }
    return out(lines.join("\n"));
  }

  const args = parseArgs(rest, tool.input);
  const parsed = z.object(tool.input).safeParse(args);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  --${String(i.path[0] ?? "").replace(/_/g, "-")}: ${i.message}`);
    err(`Neplatné parametry:\n${issues.join("\n")}\nNápověda: firststep ${cmd} --help`);
    process.exitCode = 2;
    return;
  }
  try {
    out(await tool.run(parsed.data));
  } catch (e) {
    if (e instanceof ToolError) {
      err(`✗ ${e.message}`);
      process.exitCode = 1;
      return;
    }
    throw e;
  }
}

main()
  .catch((e) => {
    err(`✗ ${(e as Error).message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (process.argv[2] !== "mcp") {
      const { client } = await import("../lib/db");
      client.close();
    }
  });
