#!/usr/bin/env node
// FirstStep CLI launcher: runs src/cli/main.ts from the project folder, so the
// .env file, the database path and the TypeScript setup are found from anywhere.
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);

const dotenv = await import("dotenv");
dotenv.config({ path: resolve(root, ".env"), quiet: true });

const { register } = await import("tsx/esm/api");
register();
await import(resolve(root, "src/cli/main.ts"));
