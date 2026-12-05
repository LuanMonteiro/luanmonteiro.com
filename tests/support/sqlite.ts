import { readFileSync } from "node:fs";
import path from "node:path";
import { Database, type SQLQueryBindings } from "bun:sqlite";
import type { SqlCommand, SqlExecutor } from "../../api/src/adapters/sql/executor";

function normalize(value: unknown): unknown {
  return typeof value === "bigint" ? Number(value) : value;
}

function normalizeRow(row: Record<string, unknown>): Record<string, unknown> {
  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) output[key] = normalize(value);
  return output;
}

export function applyMigration(db: Database): void {
  const file = path.resolve(import.meta.dirname, "../../api/migrations/0001_initial.sql");
  const text = readFileSync(file, "utf8");
  for (const part of text.split(/;\n/)) {
    const command = part.trim().replace(/;+\s*$/g, "").trim();
    if (command) db.exec(command);
  }
}

export function createSqliteExecutor(db: Database): SqlExecutor {
  return {
    async query<T extends Record<string, unknown> = Record<string, unknown>>(
      sql: string,
      parameters: readonly unknown[] = [],
    ): Promise<readonly T[]> {
      const rows = db.query(sql).all(...(parameters as SQLQueryBindings[])) as Record<string, unknown>[];
      return rows.map((row) => normalizeRow(row) as T);
    },
    async execute(sql, parameters = []) {
      const result = db.query(sql).run(...(parameters as SQLQueryBindings[]));
      return Number(result.changes);
    },
    async batch(commands: readonly SqlCommand[]) {
      if (commands.length === 0) return;
      const transaction = db.transaction(() => {
        for (const command of commands) {
          db.query(command.sql).run(...((command.parameters ?? []) as SQLQueryBindings[]));
        }
      });
      transaction();
    },
  };
}

export function openSqlite(): { db: Database; executor: SqlExecutor; close: () => void } {
  const db = new Database(":memory:");
  applyMigration(db);
  return { db, executor: createSqliteExecutor(db), close: () => db.close() };
}
