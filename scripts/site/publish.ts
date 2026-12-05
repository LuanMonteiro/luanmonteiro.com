import path from "node:path";
import { decidePublication } from "../lib/publication";
import { run } from "../lib/process";
import { hasAstroConfig } from "./verify";

const root = path.resolve(import.meta.dirname, "../..");
const site = path.join(root, "site");

if (import.meta.main) {
  if (!hasAstroConfig(site)) {
    console.log("BLOCKED: the Astro site does not exist yet (milestone 1, Codex). Nothing was published.");
    process.exit(0);
  }
  const decision = decidePublication({
    authorized: process.env.PUBLISH_AUTHORIZED,
    token: process.env.CLOUDFLARE_API_TOKEN,
    account: process.env.CLOUDFLARE_ACCOUNT_ID,
    requiresAccount: true,
    requiresDatabase: false,
  });
  if (!decision.publish) {
    console.log(decision.reason);
    process.exit(0);
  }
  process.exit(run("bun", ["run", "publish"], site));
}
