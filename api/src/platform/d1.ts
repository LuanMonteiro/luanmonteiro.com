import type { D1Database } from "@cloudflare/workers-types";
import type { SqlCommand, SqlExecutor } from "../adapters/sql/executor";

export function createD1Executor(db: D1Database): SqlExecutor {
  return {
    async query<T extends Record<string, unknown> = Record<string, unknown>>(
      sql: string,
      parameters: readonly unknown[] = [],
    ): Promise<readonly T[]> {
      const statement = parameters.length > 0 ? db.prepare(sql).bind(...parameters) : db.prepare(sql);
      const result = await statement.all<T>();
      return result.results;
    },
    async execute(sql, parameters = []) {
      const statement = parameters.length > 0 ? db.prepare(sql).bind(...parameters) : db.prepare(sql);
      const result = await statement.run();
      return result.meta.changes ?? 0;
    },
    async batch(commands) {
      if (commands.length === 0) return;
      await db.batch(commands.map((command) => prepare(db, command)));
    },
  };
}

function prepare(db: D1Database, command: SqlCommand) {
  const statement = db.prepare(command.sql);
  const parameters = command.parameters ?? [];
  return parameters.length > 0 ? statement.bind(...parameters) : statement;
}
