import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { syncRequestSchema } from "@luanmonteiro/contract-api";
import { decidePublication } from "../lib/publication";
import { hasAstroConfig } from "./verify";

const root = path.resolve(import.meta.dirname, "../..");
const site = path.join(root, "site");

export type HttpFetch = (url: string, init?: RequestInit) => Promise<Response>;

export interface SyncHttpRequest {
  origin: string;
  token: string;
  manifest: unknown;
  fetch?: HttpFetch;
}

export async function sendManifest(request: SyncHttpRequest): Promise<number> {
  const validated = syncRequestSchema.safeParse(request.manifest);
  if (!validated.success) throw new Error("Invalid manifest.");
  const fetchImpl: HttpFetch = request.fetch ?? ((url, init) => fetch(url, init));
  const response = await fetchImpl(`${request.origin.replace(/\/+$/g, "")}/api/internal/content`, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${request.token}`,
      "content-type": "application/json; charset=utf-8",
    },
    body: JSON.stringify(validated.data),
  });
  return response.status;
}

if (import.meta.main) {
  if (!hasAstroConfig(site)) {
    console.log("BLOCKED: without an Astro build there is no manifest to sync.");
    process.exit(0);
  }
  const file = path.join(site, "dist", "rateable-content.json");
  if (!existsSync(path.join(site, "dist", "index.html")) || !existsSync(file)) {
    console.error("BLOCKED: the real build does not contain rateable-content.json.");
    process.exit(1);
  }
  const decision = decidePublication({
    authorized: process.env.PUBLISH_AUTHORIZED,
    token: process.env.API_INTERNAL_TOKEN,
    requiresAccount: false,
    requiresDatabase: false,
  });
  if (!decision.publish) {
    console.log("BLOCKED: sync is not authorized or API_INTERNAL_TOKEN is missing. The API was not called.");
    process.exit(0);
  }
  const raw: unknown = JSON.parse(readFileSync(file, "utf8"));
  const origin = process.env.API_ORIGIN?.trim() || "https://luanmonteiro.com";
  try {
    const status = await sendManifest({
      origin,
      token: process.env.API_INTERNAL_TOKEN ?? "",
      manifest: raw,
    });
    if (status !== 204) {
      console.error(`Sync rejected with status ${status}.`);
      process.exit(1);
    }
    console.log("Rateable content synced.");
  } catch {
    console.error("Could not reach the API.");
    process.exit(1);
  }
}
