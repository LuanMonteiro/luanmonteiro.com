import { readFileSync } from "node:fs";
import path from "node:path";
import { decidePublication, productionDatabaseId, readJsonc } from "../lib/publication";
import { run } from "../lib/process";

const root = path.resolve(import.meta.dirname, "../..");
const api = path.join(root, "api");

export function apiDecision(wranglerText: string, env = process.env): ReturnType<typeof decidePublication> {
  const config = readJsonc(wranglerText);
  return decidePublication({
    authorized: env.PUBLISH_AUTHORIZED,
    token: env.CLOUDFLARE_API_TOKEN,
    account: env.CLOUDFLARE_ACCOUNT_ID,
    databaseId: productionDatabaseId(config),
    requiresAccount: true,
    requiresDatabase: true,
  });
}

if (import.meta.main) {
  const text = readFileSync(path.join(api, "wrangler.jsonc"), "utf8");
  const decision = apiDecision(text);
  if (!decision.publish) {
    console.log(decision.reason);
    process.exit(0);
  }
  process.exit(run("bun", ["run", "publish"], api));
}
