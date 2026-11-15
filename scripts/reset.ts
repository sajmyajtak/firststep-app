import "dotenv/config";
import { rmSync } from "node:fs";

const url = process.env.DATABASE_URL ?? "file:./data/app.db";
if (!url.startsWith("file:")) {
  console.error("Reset je povolený jen pro lokální SQLite databázi.");
  process.exit(1);
}
const path = url.replace(/^file:/, "");
for (const suffix of ["", "-wal", "-shm", "-journal"]) rmSync(path + suffix, { force: true });
console.log("✓ Lokální databáze smazána");
