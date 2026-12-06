import "./config.js";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import mysql from "mysql2/promise";
import { closePool, getPool } from "./db.js";

const database = process.env.MYSQL_DATABASE || "Jalaccess";
if (!/^[A-Za-z0-9_]+$/.test(database)) throw new Error("MYSQL_DATABASE may contain only letters, numbers, and underscores.");

const admin = await mysql.createConnection({
  host: process.env.MYSQL_HOST,
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD || "",
  charset: "utf8mb4",
});

try {
  await admin.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  const sql = await readFile(resolve(process.cwd(), "database", "schema.sql"), "utf8");
  const statements = sql.split(";").map((statement) => statement.trim()).filter(Boolean);
  for (const statement of statements) await getPool().query(statement);
  console.info(`MySQL database "${database}" schema is ready.`);
} finally {
  await admin.end();
  await closePool();
}
