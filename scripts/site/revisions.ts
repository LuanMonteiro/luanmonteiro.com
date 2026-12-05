import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const revisionPattern = /^[0-9a-f]{7,64}$/;

export function assertRevision(name: string, value: string | undefined): string {
  const revision = value?.trim().toLowerCase() ?? "";
  if (!revisionPattern.test(revision)) {
    throw new Error(`BLOCKED: ${name} is missing or invalid. The pipeline must record the commit.`);
  }
  return revision;
}

export function gitRevision(name: string, cwd: string): string {
  return assertRevision(name, execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8" }));
}

export function recordedRevisionsMatch(buildInfo: unknown, manifest: unknown, app: string, content: string): string | null {
  if (!buildInfo || typeof buildInfo !== "object") return "build-info.json is missing.";
  const info = buildInfo as { appRevision?: unknown; contentRevision?: unknown };
  if (info.appRevision !== app) return "build-info appRevision does not match the application commit.";
  if (info.contentRevision !== content) return "build-info contentRevision does not match the editorial commit.";
  if (!manifest || typeof manifest !== "object") return "rateable-content.json is missing.";
  const version = (manifest as { version?: unknown }).version;
  if (version !== content) return "rateable-content version does not match the editorial commit.";
  return null;
}

function countHtml(directory: string): number {
  if (!existsSync(directory)) return 0;
  let count = 0;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) count += countHtml(absolute);
    else if (entry.name.endsWith(".html")) count += 1;
  }
  return count;
}

function writeOutput(name: string, value: string): void {
  const output = process.env.GITHUB_OUTPUT;
  if (output) appendFileSync(output, `${name}=${value}\n`);
}

function writeEnv(name: string, value: string): void {
  const envFile = process.env.GITHUB_ENV;
  if (envFile) appendFileSync(envFile, `${name}=${value}\n`);
}

function record(): void {
  const contentDirectory = path.join(root, "content");
  if (!existsSync(path.join(contentDirectory, ".git"))) {
    throw new Error("BLOCKED: the editorial checkout is missing. Nothing was published.");
  }
  const app = gitRevision("APP_REVISION", root);
  const content = gitRevision("CONTENT_REVISION", contentDirectory);
  writeEnv("APP_REVISION", app);
  writeEnv("CONTENT_REVISION", content);
  writeEnv("CONTENT_DIR", "content");
  writeOutput("app", app);
  writeOutput("content", content);
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (summary) {
    appendFileSync(summary, `### Site source revisions\n- App revision: ${app}\n- Content revision: ${content}\n`);
  }
  console.log(`App revision: ${app}`);
  console.log(`Content revision: ${content}`);
}

function check(): void {
  const app = assertRevision("APP_REVISION", process.env.APP_REVISION);
  const content = assertRevision("CONTENT_REVISION", process.env.CONTENT_REVISION);
  const dist = path.join(root, "site", "dist");
  const buildInfo: unknown = JSON.parse(readFileSync(path.join(dist, "build-info.json"), "utf8"));
  const manifest: unknown = JSON.parse(readFileSync(path.join(dist, "rateable-content.json"), "utf8"));
  const mismatch = recordedRevisionsMatch(buildInfo, manifest, app, content);
  if (mismatch) throw new Error(`BLOCKED: ${mismatch}`);
  const entries =
    manifest && typeof manifest === "object" && Array.isArray((manifest as { contents?: unknown }).contents)
      ? (manifest as { contents: unknown[] }).contents.length
      : 0;
  console.log(`Recorded revisions match the build.`);
  console.log(`HTML pages: ${countHtml(dist)}`);
  console.log(`Rateable entries: ${entries}`);
}

if (import.meta.main) {
  try {
    if (process.argv.includes("--check")) check();
    else record();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Revision check failed.");
    process.exit(1);
  }
}
