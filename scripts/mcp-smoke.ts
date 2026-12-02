/**
 * Smoke test of the MCP server: starts `firststep mcp` like an MCP client
 * would, lists the tools and calls a few read-only ones.
 *
 *   npm run test:mcp
 */
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const root = path.resolve(import.meta.dirname, "..");
const transport = new StdioClientTransport({ command: process.execPath, args: [path.join(root, "bin", "firststep.mjs"), "mcp"], cwd: "/" });
const client = new Client({ name: "firststep-smoke", version: "1.0.0" });
await client.connect(transport);

const info = client.getServerVersion();
const { tools } = await client.listTools();
console.log(`✓ připojeno k ${info?.name} ${info?.version}, ${tools.length} nástrojů`);

let failed = 0;
async function call(name: string, args: Record<string, unknown> = {}, expectError = false) {
  const res = (await client.callTool({ name, arguments: args })) as { isError?: boolean; content: { text: string }[] };
  const ok = expectError ? !!res.isError : !res.isError;
  if (!ok) failed++;
  console.log(`${ok ? "✓" : "✗"} ${name} ${JSON.stringify(args)} → ${res.content[0]?.text.split("\n").slice(0, 3).join(" ").slice(0, 110)}`);
  return res;
}

await call("stats_show");
await call("offers_list", { category: "banks", limit: 2 });
await call("partners_list");
await call("claims_list", { status: "submitted", limit: 1 });
await call("payouts_list", { status: "requested", limit: 1 });
await call("users_list", { q: "demo" });
await call("wallet_show", { user: "demo@firststep.cz" });
await call("insights_show", { user: "demo@firststep.cz" });
await call("codes_list", { status: "active", limit: 2 });
await call("suggestions_list", { status: "new" });
await call("offer_show", { offer: "neexistuje" }, true);

await client.close();
if (failed) {
  console.error(`✗ ${failed} volání selhalo`);
  process.exit(1);
}
console.log("✓ MCP server funguje");
