import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const EXTENSIONS = new Set([".ts", ".tsx", ".js", ".mjs", ".astro"]);
const SKIP = new Set(["node_modules", "dist", ".wrangler", ".git", "coverage", "tmp", ".cache", ".pagefind"]);

const LOG_FILES = new Set(["api/src/domain/log.ts", "api/src/adapters/email/log.ts"]);

export interface Source {
  path: string;
  text: string;
}

export function violationsInText(filePath: string, text: string): string[] {
  const relative = filePath.replaceAll("\\", "/");
  const found: string[] = [];
  const lines = text.split("\n");
  const inApi = relative.startsWith("api/src/");
  const inDomainOrAdapter = relative.startsWith("api/src/domain/") || relative.startsWith("api/src/adapters/");
  const inSiteOrPackage = relative.startsWith("site/") || relative.startsWith("packages/");

  lines.forEach((line, index) => {
    const number = index + 1;
    const mark = (message: string) => found.push(`${relative}:${number}: ${message}`);
    if ((inApi || inSiteOrPackage) && /(?:from\s+|import\s*\(\s*)['"]bun:/.test(line)) {
      mark("Bun-only API import.");
    }
    if ((inApi || inSiteOrPackage) && /\bMath\.random\s*\(/.test(line)) {
      mark("Math.random is not allowed; use crypto.getRandomValues.");
    }
    if (inApi && /\bprocess\.env\b/.test(line)) {
      mark("process.env does not enter the Worker; use the platform environment.");
    }
    if (inApi && /x-forwarded-for/i.test(line)) {
      mark("X-Forwarded-For can be spoofed; use CF-Connecting-IP.");
    }
    if (
      inDomainOrAdapter &&
      /(?:from\s+|import\s*\(\s*)['"][^'"]*(?:hono|@cloudflare|cloudflare:|wrangler|\/platform\/)/.test(line)
    ) {
      mark("Domain and adapters do not import Hono, Cloudflare, or platform.");
    }
    if (inSiteOrPackage && /(?:from\s+|import\s*\(\s*)['"][^'"]*(?:hono|@cloudflare|cloudflare:|wrangler)/.test(line)) {
      mark("Site and packages do not import Hono, Cloudflare, or Wrangler.");
    }
    if (inApi && /\bconsole\.(?:log|info|debug|warn|error)\s*\(/.test(line) && !LOG_FILES.has(relative)) {
      mark("console is allowed only in the logger and the log email adapter.");
    }
  });
  return found;
}

export function listSources(root: string): Source[] {
  const sources: Source[] = [];
  const visit = (directory: string) => {
    for (const entry of readdirSync(directory)) {
      if (SKIP.has(entry)) continue;
      const absolute = path.join(directory, entry);
      const info = statSync(absolute);
      if (info.isDirectory()) {
        visit(absolute);
        continue;
      }
      if (!EXTENSIONS.has(path.extname(entry))) continue;
      const relative = path.relative(root, absolute).replaceAll("\\", "/");
      if (relative.startsWith("tests/") || relative.startsWith("scripts/")) continue;
      sources.push({ path: relative, text: readFileSync(absolute, "utf8") });
    }
  };
  visit(root);
  return sources;
}

export function violationsInTree(root: string): string[] {
  return listSources(root).flatMap((source) => violationsInText(source.path, source.text));
}

if (import.meta.main) {
  const root = path.resolve(import.meta.dirname, "..");
  const found = violationsInTree(root);
  if (found.length === 0) {
    console.log("Boundaries hold.");
  } else {
    for (const item of found) console.error(item);
    process.exitCode = 1;
  }
}
