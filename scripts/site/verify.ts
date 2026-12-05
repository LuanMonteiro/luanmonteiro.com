import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { syncRequestSchema } from "@luanmonteiro/contract-api";
import { run } from "../lib/process";
import { brokenLinks } from "./links";
import { validateContentNames } from "./validate-content-names";

const root = path.resolve(import.meta.dirname, "../..");
const site = path.join(root, "site");
const dist = path.join(site, "dist");

export function hasAstroConfig(directory: string): boolean {
  return ["astro.config.mjs", "astro.config.ts", "astro.config.mts", "astro.config.js"].some((name) =>
    existsSync(path.join(directory, name)),
  );
}

export function manifestPresent(distDirectory: string): boolean {
  const file = path.join(distDirectory, "rateable-content.json");
  if (!existsSync(file)) return false;
  try {
    const raw: unknown = JSON.parse(readFileSync(file, "utf8"));
    return syncRequestSchema.safeParse(raw).success;
  } catch {
    return false;
  }
}

function ensureFixture(): void {
  if (existsSync(path.join(dist, "index.html")) || existsSync(path.join(dist, "404.html"))) return;
  mkdirSync(dist, { recursive: true });
  writeFileSync(path.join(dist, "404.html"), "<!doctype html><title>404</title>\n");
}

function listHtml(directory: string, prefix = ""): { path: string; html: string }[] {
  const output: { path: string; html: string }[] = [];
  if (!existsSync(directory)) return output;
  for (const entry of readdirSync(directory)) {
    const absolute = path.join(directory, entry);
    const relative = prefix ? `${prefix}/${entry}` : entry;
    if (statSync(absolute).isDirectory()) {
      output.push(...listHtml(absolute, relative));
      continue;
    }
    if (entry.endsWith(".html")) output.push({ path: relative, html: readFileSync(absolute, "utf8") });
  }
  return output;
}

function pagefindAvailable(): boolean {
  const binaries = [
    path.join(root, "node_modules", ".bin", "pagefind"),
    path.join(site, "node_modules", ".bin", "pagefind"),
  ];
  return binaries.some((binary) => existsSync(binary));
}

if (import.meta.main) {
  try {
    validateContentNames();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Invalid content names.");
    process.exit(1);
  }
  if (!hasAstroConfig(site)) {
    console.warn(
      "WARNING: Astro config is missing (milestone 1, Codex). Build, Pagefind, links, publication, and sync were skipped.",
    );
    ensureFixture();
    process.exit(run("bun", ["run", "check"], site));
  }

  const typeCode = run("bun", ["run", "--filter", "@luanmonteiro/site", "check:types"], root);
  if (typeCode !== 0) process.exit(typeCode);
  // CI keeps warnings and errors. Info lines name every generated route, including an unpublished preview.
  const buildCode =
    process.env.GITHUB_ACTIONS === "true"
      ? run("bun", ["-e", 'import { build } from "astro"; await build({ logLevel: "warn" });'], site)
      : run("bun", ["run", "--filter", "@luanmonteiro/site", "build"], root);
  if (buildCode !== 0) process.exit(buildCode);

  if (!existsSync(path.join(dist, "index.html"))) {
    console.error("BLOCKED: the site build did not produce dist/index.html.");
    process.exit(1);
  }
  if (!manifestPresent(dist)) {
    console.error("BLOCKED: the real build does not contain a valid rateable-content.json.");
    process.exit(1);
  }
  if (!pagefindAvailable()) {
    console.error(
      "BLOCKED: Pagefind is not installed. Search (D15) runs only after the site build exists and the binary is available.",
    );
    process.exit(1);
  }

  const pagefindCode = run("bunx", ["pagefind", "--site", "dist"], site);
  if (pagefindCode !== 0) process.exit(pagefindCode);

  const files = listHtml(dist);
  const broken = brokenLinks(files, (pathname) => existsSync(path.join(dist, pathname.replace(/^\/+/, ""))));
  if (broken.length > 0) {
    for (const item of broken) {
      console.error(`Broken internal link in ${item.file}: ${item.href}`);
    }
    process.exit(1);
  }
  process.exit(run("bun", ["run", "check"], site));
}
