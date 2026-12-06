import mysql, { type Pool, type PoolConnection, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

let pool: Pool | undefined;
export type SqlParameter = string | number | bigint | boolean | Date | null | Buffer | Uint8Array |
  SqlParameter[] | { [key: string]: SqlParameter };

function databaseConfig() {
  const host = process.env.MYSQL_HOST;
  const user = process.env.MYSQL_USER;
  const database = process.env.MYSQL_DATABASE || "Jalaccess";
  const port = Number(process.env.MYSQL_PORT || 3306);
  if (!host || !user || !Number.isInteger(port) || port < 1 || port > 65_535 || !/^[A-Za-z0-9_]+$/.test(database)) {
    throw new Error("Set valid MYSQL_HOST, MYSQL_PORT, MYSQL_USER, and MYSQL_DATABASE backend settings.");
  }
  return {
    host,
    port,
    user,
    password: process.env.MYSQL_PASSWORD || "",
    database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: true,
    timezone: "Z" as const,
    charset: "utf8mb4",
  };
}

export function getPool(): Pool {
  pool ??= mysql.createPool(databaseConfig());
  return pool;
}

export async function query<T extends RowDataPacket[]>(sql: string, values: SqlParameter[] = []): Promise<T> {
  const [rows] = await getPool().execute<T>(sql, values);
  return rows;
}

export async function execute(sql: string, values: SqlParameter[] = []): Promise<ResultSetHeader> {
  const [result] = await getPool().execute<ResultSetHeader>(sql, values);
  return result;
}

export async function inTransaction<T>(work: (connection: PoolConnection) => Promise<T>): Promise<T> {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function closePool(): Promise<void> {
  if (!pool) return;
  const current = pool;
  pool = undefined;
  await current.end();
}

export async function consumeRateLimit(userId: string, scope: string, max: number, windowSeconds: number): Promise<boolean> {
  if (!/^[a-z0-9_-]{1,40}$/.test(scope) || max < 1 || windowSeconds < 1) {
    throw new Error("Invalid rate limit request.");
  }
  return inTransaction(async (connection) => {
    const [rows] = await connection.execute<(RowDataPacket & {
      request_count: number;
      window_started_at: string;
    })[]>(
      "SELECT request_count, window_started_at FROM api_rate_limits WHERE user_id=? AND scope=? FOR UPDATE",
      [userId, scope],
    );
    const current = rows[0];
    if (!current) {
      await connection.execute(
        "INSERT INTO api_rate_limits (user_id, scope, window_started_at, request_count) VALUES (?, ?, UTC_TIMESTAMP(), 1)",
        [userId, scope],
      );
      return true;
    }

    const started = new Date(`${current.window_started_at}Z`).getTime();
    if (Date.now() - started >= windowSeconds * 1000) {
      await connection.execute(
        "UPDATE api_rate_limits SET window_started_at=UTC_TIMESTAMP(), request_count=1 WHERE user_id=? AND scope=?",
        [userId, scope],
      );
      return true;
    }
    if (current.request_count >= max) return false;
    await connection.execute(
      "UPDATE api_rate_limits SET request_count=request_count+1 WHERE user_id=? AND scope=?",
      [userId, scope],
    );
    return true;
  });
}
