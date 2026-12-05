export interface SqlCommand {
  sql: string;
  parameters?: readonly unknown[];
}

export interface SqlExecutor {
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    sql: string,
    parameters?: readonly unknown[],
  ): Promise<readonly T[]>;
  execute(sql: string, parameters?: readonly unknown[]): Promise<number>;
  batch(commands: readonly SqlCommand[]): Promise<void>;
}
