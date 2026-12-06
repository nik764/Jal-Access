import "./config.js";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { closePool, getPool } from "./db.js";

if (process.env.NODE_ENV === "production" || process.env.ALLOW_DEVELOPMENT_SEED !== "true") {
  throw new Error("Seeding is disabled by default. Set ALLOW_DEVELOPMENT_SEED=true only for a development database.");
}

try {
  const sql = await readFile(resolve(process.cwd(), "database", "seed.sql"), "utf8");
  const statements = sql.split(";").map((statement) => statement.trim()).filter(Boolean);
  for (const statement of statements) await getPool().query(statement);
  console.info("Development sample data was inserted without replacing existing rows.");
} finally {
  await closePool();
}
