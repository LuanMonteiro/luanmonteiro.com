import { spawnSync } from "node:child_process";

export function run(command: string, args: readonly string[], cwd: string): number {
  const result = spawnSync(command, [...args], {
    cwd,
    stdio: "inherit",
    env: {
      ...process.env,
      CI: process.env.CI ?? "true",
      WRANGLER_SEND_METRICS: "false",
    },
  });
  if (result.error) {
    console.error(`Could not run ${command}.`);
    return 1;
  }
  return result.status ?? 1;
}
