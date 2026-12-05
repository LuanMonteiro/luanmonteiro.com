import { spawnSync } from "node:child_process";
import { appendFileSync, chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const revisionPattern = /^[0-9a-f]{7,64}$/;
const githubHostKey = "github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl";

export interface TipInput {
  requested: boolean;
  applicationRevision: string;
  applicationMain: string | null;
  contentRevision: string;
  contentMain: string | null;
}

export interface TipDecision {
  publish: boolean;
  failure: "skip" | "blocked" | null;
  reason: string;
}

function normalize(value: string | null): string | null {
  if (value === null) return null;
  const revision = value.trim().toLowerCase();
  return revisionPattern.test(revision) ? revision : null;
}

export function decideTipPublication(input: TipInput): TipDecision {
  if (!input.requested) {
    return { publish: false, failure: "skip", reason: "Publication was not requested." };
  }
  const applicationRevision = normalize(input.applicationRevision);
  const contentRevision = normalize(input.contentRevision);
  if (!applicationRevision || !contentRevision) {
    return {
      publish: false,
      failure: "blocked",
      reason: "BLOCKED: revisions are missing. Nothing was published.",
    };
  }
  const applicationMain = normalize(input.applicationMain);
  const contentMain = normalize(input.contentMain);
  if (input.applicationMain === null || applicationMain === null) {
    return {
      publish: false,
      failure: input.applicationMain === null ? "skip" : "blocked",
      reason:
        input.applicationMain === null
          ? "SKIP: the application repository has no main branch. Nothing was published."
          : "BLOCKED: the application main revision is invalid. Nothing was published.",
    };
  }
  if (input.contentMain === null || contentMain === null) {
    return {
      publish: false,
      failure: input.contentMain === null ? "skip" : "blocked",
      reason:
        input.contentMain === null
          ? "SKIP: the editorial repository has no main branch. Nothing was published."
          : "BLOCKED: the editorial main revision is invalid. Nothing was published.",
    };
  }
  if (applicationRevision !== applicationMain) {
    return {
      publish: false,
      failure: "skip",
      reason: `SKIP: application main is ${applicationMain}; this build is ${applicationRevision}. A newer build publishes.`,
    };
  }
  if (contentRevision !== contentMain) {
    return {
      publish: false,
      failure: "skip",
      reason: `SKIP: editorial main is ${contentMain}; this build is ${contentRevision}. A newer build publishes.`,
    };
  }
  return { publish: true, failure: null, reason: "Revisions match the tips of main." };
}

function assertRepository(value: string): string {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(value)) {
    throw new Error("BLOCKED: repository name is invalid. Nothing was published.");
  }
  return value;
}

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function applicationMain(repository: string): string | null {
  const result = spawnSync("gh", ["api", `repos/${repository}/git/ref/heads/main`, "--jq", ".object.sha"], {
    encoding: "utf8",
  });
  if (result.status === 0) return result.stdout.trim();
  const detail = `${result.stdout}\n${result.stderr}`;
  if (detail.includes("Not Found")) return null;
  throw new Error("BLOCKED: the application main revision could not be read. Nothing was published.");
}

function contentMain(repository: string, key: string): string | null {
  if (!key.trim()) throw new Error("BLOCKED: CONTENT_CHECKOUT_KEY is missing. Nothing was published.");
  const directory = mkdtempSync(path.join(tmpdir(), "content-tip-"));
  const keyPath = path.join(directory, "key");
  const knownHosts = path.join(directory, "known_hosts");
  try {
    writeFileSync(keyPath, key.endsWith("\n") ? key : `${key}\n`, { mode: 0o600 });
    chmodSync(keyPath, 0o600);
    writeFileSync(knownHosts, `${githubHostKey}\n`, { mode: 0o600 });
    const result = spawnSync("git", ["ls-remote", `git@github.com:${assertRepository(repository)}.git`, "refs/heads/main"], {
      encoding: "utf8",
      env: {
        ...process.env,
        GIT_SSH_COMMAND: `ssh -i ${shellQuote(keyPath)} -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=${shellQuote(knownHosts)}`,
      },
    });
    if (result.status !== 0) {
      const detail = (result.stderr ?? "").split("\n").map((line) => line.trim()).find(Boolean) ?? "";
      const safe = /PRIVATE|BEGIN |ssh-ed25519 AAAA/.test(detail) ? "" : detail.slice(0, 180);
      throw new Error(`BLOCKED: the editorial main revision could not be read. Nothing was published. ${safe}`.trim());
    }
    const line = result.stdout.trim().split("\n").find((item) => item.endsWith("refs/heads/main"));
    if (!line) return null;
    return line.split(/\s+/)[0] ?? null;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  try {
    const requested = process.env.PUBLISH_REQUESTED === "1";
    if (requested && !process.env.CONTENT_CHECKOUT_KEY?.trim()) {
      throw new Error("BLOCKED: CONTENT_CHECKOUT_KEY is missing. Nothing was published.");
    }
    const decision = decideTipPublication({
      requested,
      applicationRevision: process.env.APP_REVISION ?? "",
      contentRevision: process.env.CONTENT_REVISION ?? "",
      applicationMain: requested ? applicationMain(assertRepository(process.env.APP_REPOSITORY ?? "LuanMonteiro/luanmonteiro.com")) : null,
      contentMain: requested
        ? contentMain(
            process.env.CONTENT_REPOSITORY ?? "LuanMonteiro/luanmonteiro-content",
            process.env.CONTENT_CHECKOUT_KEY ?? "",
          )
        : null,
    });
    const output = process.env.GITHUB_OUTPUT;
    if (output) appendFileSync(output, `publish=${decision.publish}\n`);
    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary) appendFileSync(summary, `### Publication\n${decision.reason}\n`);
    console.log(decision.reason);
    if (decision.failure === "blocked") process.exit(1);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Publication guard failed.");
    process.exit(1);
  }
}
