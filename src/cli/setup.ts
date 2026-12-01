import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

type Client = "claude-code" | "claude-desktop" | "cursor";
export const CLIENTS: Client[] = ["claude-code", "claude-desktop", "cursor"];

function desktopConfigPath() {
  const home = os.homedir();
  if (process.platform === "darwin") return path.join(home, "Library", "Application Support", "Claude", "claude_desktop_config.json");
  if (process.platform === "win32") return path.join(process.env.APPDATA ?? path.join(home, "AppData", "Roaming"), "Claude", "claude_desktop_config.json");
  return path.join(home, ".config", "Claude", "claude_desktop_config.json");
}

export function plan(client: Client, root: string) {
  const bin = path.join(root, "bin", "firststep.mjs");
  if (client === "claude-code") {
    return {
      client,
      file: path.join(root, ".mcp.json"),
      // project-scoped: Claude Code starts servers from the project folder
      entry: { command: "node", args: ["bin/firststep.mjs", "mcp"] },
      note: `Nebo pro všechny projekty: claude mcp add --scope user firststep -- node "${bin}" mcp`,
    };
  }
  return {
    client,
    file: client === "claude-desktop" ? desktopConfigPath() : path.join(os.homedir(), ".cursor", "mcp.json"),
    // GUI apps often lack the shell PATH, so use this node's absolute path
    entry: { command: process.execPath, args: [bin, "mcp"] },
    note: "Po zápisu aplikaci restartuj.",
  };
}

export function apply(p: ReturnType<typeof plan>) {
  let config: { mcpServers?: Record<string, unknown> } = {};
  if (existsSync(p.file)) {
    const raw = readFileSync(p.file, "utf8").trim();
    config = raw ? JSON.parse(raw) : {};
  } else {
    mkdirSync(path.dirname(p.file), { recursive: true });
  }
  config.mcpServers = { ...(config.mcpServers ?? {}), firststep: p.entry };
  writeFileSync(p.file, JSON.stringify(config, null, 2) + "\n");
}
