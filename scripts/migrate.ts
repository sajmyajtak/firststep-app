import "dotenv/config";
import { mkdirSync } from "node:fs";
import { migrate } from "drizzle-orm/libsql/migrator";

mkdirSync("./data", { recursive: true });
const { db, client } = await import("../src/lib/db/index");

await migrate(db, { migrationsFolder: "./drizzle" });
console.log("✓ Migrace databáze proběhly");
client.close();
