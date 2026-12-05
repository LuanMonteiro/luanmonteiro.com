import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const shaPattern = /^[0-9a-f]{7,64}$/;
const namePattern = /^[A-Za-z0-9._](?:[A-Za-z0-9._/-]*[A-Za-z0-9._-])?$/;
const githubHostKey = "github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl";

export function editorialFetchSpec(ref: string): string {
  const value = ref.trim();
  if (shaPattern.test(value)) return value;
  if (!namePattern.test(value) || value.includes("..") || value.includes("//")) {
    throw new Error("BLOCKED: editorial ref is invalid. Nothing was checked out.");
  }
  return `refs/heads/${value}:refs/remotes/origin/${value}`;
}

function assertRepository(value: string): string {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value)) {
    throw new Error("BLOCKED: repository name is invalid. Nothing was checked out.");
  }
  return value;
}

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function safeDetail(stderr: string): string {
  const detail = stderr.split("\n").map((line) => line.trim()).find(Boolean) ?? "";
  return /PRIVATE|BEGIN |ssh-ed25519 AAAA/.test(detail) ? "" : detail.slice(0, 180);
}

function git(args: string[], env: NodeJS.ProcessEnv): void {
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8", env });
  if (result.status === 0) return;
  const safe = safeDetail(result.stderr ?? "");
  throw new Error(`BLOCKED: the editorial source could not be checked out. Nothing was published. ${safe}`.trim());
}

if (import.meta.main) {
  const destination = path.join(root, "content");
  const directory = mkdtempSync(path.join(tmpdir(), "content-checkout-"));
  const keyPath = path.join(directory, "key");
  const knownHosts = path.join(directory, "known_hosts");
  let created = false;
  try {
    const key = process.env.CONTENT_CHECKOUT_KEY ?? "";
    if (!key.trim()) throw new Error("BLOCKED: CONTENT_CHECKOUT_KEY is missing. Nothing was checked out.");
    const repository = assertRepository(process.env.CONTENT_REPOSITORY ?? "LuanMonteiro/luanmonteiro-content");
    const spec = editorialFetchSpec(process.env.CONTENT_REF ?? "main");
    if (existsSync(destination)) throw new Error("BLOCKED: content/ already exists. Nothing was checked out.");
    created = true;
    writeFileSync(keyPath, key.endsWith("\n") ? key : `${key}\n`, { mode: 0o600 });
    chmodSync(keyPath, 0o600);
    writeFileSync(knownHosts, `${githubHostKey}\n`, { mode: 0o600 });
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      GIT_TERMINAL_PROMPT: "0",
      GIT_SSH_COMMAND: `ssh -i ${shellQuote(keyPath)} -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=${shellQuote(knownHosts)}`,
    };
    git(["init", "-q", "-b", "main", "content"], env);
    git(["-C", "content", "remote", "add", "origin", `git@github.com:${repository}.git`], env);
    git(["-C", "content", "fetch", "--quiet", "--no-tags", "--no-recurse-submodules", "origin", spec], env);
    git(["-C", "content", "checkout", "-q", "--detach", "FETCH_HEAD"], env);
    const head = spawnSync("git", ["-C", "content", "rev-parse", "HEAD"], { cwd: root, encoding: "utf8", env });
    const revision = head.stdout?.trim().toLowerCase() ?? "";
    if (head.status !== 0 || !shaPattern.test(revision) || revision.length !== 40) {
      throw new Error("BLOCKED: the editorial checkout has no commit. Nothing was published.");
    }
    if (shaPattern.test(spec) && !revision.startsWith(spec)) {
      throw new Error("BLOCKED: the editorial checkout does not match the requested commit. Nothing was published.");
    }
    console.log(`Editorial source: ${revision}`);
  } catch (error) {
    if (created) rmSync(destination, { recursive: true, force: true });
    console.error(error instanceof Error ? error.message : "Editorial checkout failed.");
    process.exitCode = 1;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}
