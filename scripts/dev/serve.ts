import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { LOCAL_PORTS } from "./proxy";

export const DEV_SERVICES = [
  { name: "site", script: "site:dev", port: LOCAL_PORTS.site },
  { name: "api", script: "api:dev", port: LOCAL_PORTS.api },
  { name: "proxy", script: "dev:proxy", port: LOCAL_PORTS.proxy },
] as const;

export const LOCAL_DEV_VAR_KEYS = [
  "INTERNAL_TOKEN",
  "RATE_LIMIT_SECRET",
  "EMAIL_SECRET",
  "AUTHOR_EMAIL",
  "ALLOWED_ORIGINS",
] as const;

const READY_TIMEOUT_MS = 120_000;
const STOP_TIMEOUT_MS = 5_000;
const API_PROBE = "/api/ratings/publications/dev-probe";

export function proxyOrigin(port = LOCAL_PORTS.proxy): string {
  return `http://127.0.0.1:${port}`;
}

export function availableLines(): readonly string[] {
  return [
    `Local environment is available at ${proxyOrigin()}`,
    `site 127.0.0.1:${LOCAL_PORTS.site} · api 127.0.0.1:${LOCAL_PORTS.api} · proxy 127.0.0.1:${LOCAL_PORTS.proxy}`,
  ];
}

export function parseDevVars(text: string): Map<string, string> {
  const values = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const separator = trimmed.indexOf("=");
    if (separator <= 0) continue;
    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim();
    if (key) values.set(key, value);
  }
  return values;
}

export function devVarProblems(text: string, origin = proxyOrigin()): string[] {
  const values = parseDevVars(text);
  const problems: string[] = [];
  for (const key of LOCAL_DEV_VAR_KEYS) {
    if (!values.get(key)) problems.push(`api/.dev.vars is missing ${key}.`);
  }
  const allowed = values.get("ALLOWED_ORIGINS");
  if (allowed && !allowed.split(",").map((item) => item.trim()).includes(origin)) {
    problems.push(`api/.dev.vars ALLOWED_ORIGINS must include ${origin}.`);
  }
  return problems;
}

export function migrationIsLocal(script: string): boolean {
  return /(?:^|\s)--local(?:\s|$)/.test(script) && !/(?:^|\s)--remote(?:\s|$)/.test(script);
}

export function scriptBindsPort(script: string, port: number): boolean {
  return script.includes(`--port ${port}`) || script.includes(`--port=${port}`);
}

export interface LocalDevInspection {
  siteDevScript?: string;
  apiDevScript?: string;
  migrateScript?: string;
  proxyScript?: string;
  rootSiteScript?: string;
  rootApiScript?: string;
  rootMigrateScript?: string;
  present: {
    wrangler: boolean;
    astro: boolean;
    astroConfig: boolean;
    wranglerConfig: boolean;
    migrations: boolean;
    content: boolean;
    devVars: boolean;
  };
  devVarsText?: string;
  busyPorts: readonly { name: string; port: number }[];
}

export function inspectLocalDev(input: LocalDevInspection): string[] {
  const errors: string[] = [];
  if (!input.present.wrangler || !input.present.astro) {
    errors.push("Dependencies are not installed. Run bun install from the repository root.");
  }
  if (!input.present.astroConfig) errors.push("Missing site/astro.config.mjs.");
  if (!input.present.wranglerConfig) errors.push("Missing api/wrangler.jsonc.");
  if (!input.present.migrations) errors.push("Missing api/migrations.");
  if (!input.present.content) {
    errors.push("Editorial source is missing. Clone luanmonteiro-content into content/ or set CONTENT_DIR.");
  }
  if (input.rootSiteScript !== "bun run --filter @luanmonteiro/site dev") {
    errors.push("site:dev must keep delegating to the site workspace.");
  }
  if (input.rootApiScript !== "bun run --filter @luanmonteiro/api dev") {
    errors.push("api:dev must keep delegating to the API workspace.");
  }
  if (input.rootMigrateScript !== "bun run --filter @luanmonteiro/api migrate:local") {
    errors.push("api:migrate:local must keep delegating to the API workspace.");
  }
  if (!input.siteDevScript) errors.push("Missing script site dev.");
  else if (!scriptBindsPort(input.siteDevScript, LOCAL_PORTS.site) || !input.siteDevScript.includes("--host 127.0.0.1")) {
    errors.push(`site dev must keep the existing host 127.0.0.1 and port ${LOCAL_PORTS.site}.`);
  }
  if (!input.apiDevScript) errors.push("Missing script api dev.");
  else if (
    !scriptBindsPort(input.apiDevScript, LOCAL_PORTS.api) ||
    !input.apiDevScript.includes("--ip 127.0.0.1") ||
    !migrationIsLocal(input.apiDevScript)
  ) {
    errors.push(`api dev must keep the local runtime on 127.0.0.1:${LOCAL_PORTS.api}.`);
  }
  if (input.proxyScript !== "bun scripts/dev/proxy.ts") {
    errors.push("dev:proxy must keep pointing at scripts/dev/proxy.ts.");
  }
  if (!input.migrateScript) errors.push("Missing script migrate:local.");
  else if (!migrationIsLocal(input.migrateScript)) {
    errors.push("Refusing to prepare D1: migrate:local must apply only to the local database (--local).");
  }
  if (!input.present.devVars) {
    errors.push("Missing api/.dev.vars. Copy api/.dev.vars.example and replace the placeholder values.");
  } else if (input.devVarsText !== undefined) {
    errors.push(...devVarProblems(input.devVarsText));
  }
  for (const busy of input.busyPorts) {
    errors.push(
      `Port ${busy.port} is already in use (${busy.name}). Stop the process listening on 127.0.0.1:${busy.port} and run bun run dev again.`,
    );
  }
  return errors;
}

export function readRepositoryDev(root: string): LocalDevInspection {
  const rootScripts = readScripts(path.join(root, "package.json"));
  const siteScripts = readScripts(path.join(root, "site/package.json"));
  const apiScripts = readScripts(path.join(root, "api/package.json"));
  const content = path.resolve(root, process.env.CONTENT_DIR ?? "content");
  const devVarsPath = path.join(root, "api/.dev.vars");
  const devVars = existsSync(devVarsPath);
  return {
    siteDevScript: siteScripts.dev,
    apiDevScript: apiScripts.dev,
    migrateScript: apiScripts["migrate:local"],
    proxyScript: rootScripts["dev:proxy"],
    rootSiteScript: rootScripts["site:dev"],
    rootApiScript: rootScripts["api:dev"],
    rootMigrateScript: rootScripts["api:migrate:local"],
    present: {
      wrangler: existsSync(path.join(root, "node_modules/wrangler/bin/wrangler.js")),
      astro: existsSync(path.join(root, "site/node_modules/astro/package.json")),
      astroConfig: existsSync(path.join(root, "site/astro.config.mjs")),
      wranglerConfig: existsSync(path.join(root, "api/wrangler.jsonc")),
      migrations: existsSync(path.join(root, "api/migrations")) && readdirSync(path.join(root, "api/migrations")).some((name) => name.endsWith(".sql")),
      content: existsSync(content),
      devVars,
    },
    devVarsText: devVars ? readFileSync(devVarsPath, "utf8") : undefined,
    busyPorts: [],
  };
}

export async function portAccepts(port: number, hostname = "127.0.0.1", timeoutMs = 400): Promise<boolean> {
  return await new Promise((resolve) => {
    let settled = false;
    const finish = (value: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    void Bun.connect({
      hostname,
      port,
      socket: {
        open(socket) {
          socket.end();
          finish(true);
        },
        data() {},
        error() {
          finish(false);
        },
        close() {},
        connectError() {
          finish(false);
        },
      },
    }).catch(() => finish(false));
  });
}

export function signalProcessGroup(pid: number, signal: NodeJS.Signals): void {
  if (!Number.isInteger(pid) || pid <= 0) return;
  try {
    process.kill(-pid, signal);
    return;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ESRCH" && code !== "EPERM") throw error;
  }
  try {
    process.kill(pid, signal);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ESRCH") throw error;
  }
}

interface Running {
  name: string;
  pid: number;
  exited: Promise<number>;
  exitCode: number | null;
}

const state: { shuttingDown: boolean; children: Running[] } = { shuttingDown: false, children: [] };

function readScripts(file: string): Record<string, string> {
  if (!existsSync(file)) return {};
  const parsed = JSON.parse(readFileSync(file, "utf8")) as { scripts?: Record<string, string> };
  return parsed.scripts ?? {};
}

function childEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) env[key] = value;
  }
  env.WRANGLER_SEND_METRICS = "false";
  return env;
}

function writeLines(buffer: string, name: string): string {
  const parts = buffer.split(/\r\n|\n|\r/);
  const rest = parts.pop() ?? "";
  for (const line of parts) process.stdout.write(`[${name}] ${line}\n`);
  return rest;
}

async function prefixStream(stream: ReadableStream<Uint8Array> | null, name: string): Promise<void> {
  if (!stream) return;
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true });
      buffer = writeLines(buffer, name);
    }
    buffer += decoder.decode();
    if (buffer) process.stdout.write(`[${name}] ${buffer}\n`);
  } catch {
    // The child closed the pipe.
  }
}

function spawnLogged(name: string, cmd: readonly string[], cwd: string): Running {
  let resolveExit = (_code: number) => {};
  const running: Running = {
    name,
    pid: 0,
    exitCode: null,
    exited: new Promise<number>((resolve) => {
      resolveExit = resolve;
    }),
  };
  const child = Bun.spawn({
    cmd: [...cmd],
    cwd,
    env: childEnv(),
    detached: true,
    stdin: "ignore",
    stdout: "pipe",
    stderr: "pipe",
    onExit(_subprocess, code) {
      running.exitCode = code ?? 1;
      resolveExit(running.exitCode);
    },
  });
  running.pid = child.pid;
  void prefixStream(child.stdout, name);
  void prefixStream(child.stderr, name);
  state.children.push(running);
  return running;
}

async function stopAll(children: readonly Running[]): Promise<void> {
  for (const child of children) signalProcessGroup(child.pid, "SIGTERM");
  const pending = children.map((child) => child.exited);
  const finished = await Promise.race([
    Promise.all(pending).then(() => true),
    Bun.sleep(STOP_TIMEOUT_MS).then(() => false),
  ]);
  if (finished) return;
  for (const child of children) signalProcessGroup(child.pid, "SIGKILL");
  await Promise.race([Promise.all(pending).then(() => true), Bun.sleep(2_000).then(() => false)]);
}

function requestShutdown(signal: NodeJS.Signals): void {
  if (state.shuttingDown) {
    for (const child of state.children) signalProcessGroup(child.pid, "SIGKILL");
    return;
  }
  state.shuttingDown = true;
  process.stdout.write(`\n[dev] Stopping local services (${signal}).\n`);
  void (async () => {
    await stopAll([...state.children]);
    process.exit(0);
  })();
}

async function serviceStatus(url: string): Promise<number> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2_000), redirect: "manual" });
    await response.body?.cancel();
    return response.status;
  } catch {
    return 0;
  }
}

function accepts(status: number, ceiling: number): boolean {
  return status >= 200 && status < ceiling;
}

export function probesToRequest<T extends { url: string }>(probes: readonly T[], accepted: ReadonlySet<string>): T[] {
  return probes.filter((probe) => !accepted.has(probe.url));
}

async function waitUntilReady(): Promise<string | null> {
  const started = Date.now();
  const probes = [
    { name: "site", url: `http://127.0.0.1:${LOCAL_PORTS.site}/`, ceiling: 400 },
    { name: "api", url: `http://127.0.0.1:${LOCAL_PORTS.api}${API_PROBE}`, ceiling: 500 },
    { name: "proxy", url: `${proxyOrigin()}/`, ceiling: 400 },
    { name: "proxy", url: `${proxyOrigin()}${API_PROBE}`, ceiling: 500 },
  ];
  const accepted = new Set<string>();
  let last = "the services did not respond";
  while (!state.shuttingDown) {
    const crashed = state.children.find((child) => child.exitCode !== null);
    if (crashed) return `${crashed.name} exited during startup (exit ${crashed.exitCode}).`;
    const failures: string[] = [];
    for (const probe of probesToRequest(probes, accepted)) {
      const status = await serviceStatus(probe.url);
      if (accepts(status, probe.ceiling)) {
        accepted.add(probe.url);
        continue;
      }
      failures.push(`${probe.name} is not ready at ${probe.url} (${status === 0 ? "connection failed" : `HTTP ${status}`})`);
    }
    if (accepted.size === probes.length) return null;
    last = failures.join("; ");
    if (Date.now() - started > READY_TIMEOUT_MS) return last;
    await Bun.sleep(300);
  }
  return null;
}

async function occupiedPorts(): Promise<{ name: string; port: number }[]> {
  const busy: { name: string; port: number }[] = [];
  for (const service of DEV_SERVICES) {
    if (await portAccepts(service.port)) busy.push({ name: service.name, port: service.port });
  }
  return busy;
}

async function run(root: string): Promise<number> {
  const inspection = readRepositoryDev(root);
  const errors = inspectLocalDev({ ...inspection, busyPorts: await occupiedPorts() });
  if (errors.length > 0) {
    process.stderr.write("[dev] Could not start the local environment.\n");
    for (const error of errors) process.stderr.write(`[dev] ${error}\n`);
    return 1;
  }

  process.stdout.write("[dev] Preparing the local D1 database.\n");
  const migration = spawnLogged("d1", [process.execPath, "run", "api:migrate:local"], root);
  const migrationCode = await migration.exited;
  state.children = state.children.filter((child) => child !== migration);
  if (state.shuttingDown) return 0;
  if (migrationCode !== 0) {
    process.stderr.write(`[dev] Local D1 preparation failed (exit ${migrationCode}).\n`);
    return migrationCode;
  }

  const busyAfterMigration = await occupiedPorts();
  if (busyAfterMigration.length > 0) {
    process.stderr.write("[dev] Could not start the local environment.\n");
    for (const error of inspectLocalDev({ ...inspection, busyPorts: busyAfterMigration })) {
      if (error.startsWith("Port ")) process.stderr.write(`[dev] ${error}\n`);
    }
    return 1;
  }

  for (const service of DEV_SERVICES) {
    if (state.shuttingDown) return 0;
    try {
      spawnLogged(service.name, [process.execPath, "run", service.script], root);
    } catch (error) {
      process.stderr.write(
        `[dev] Could not start ${service.name}: ${error instanceof Error ? error.message : "spawn failed"}.\n`,
      );
      await stopAll([...state.children]);
      return 1;
    }
  }

  const failure = await waitUntilReady();
  if (state.shuttingDown) return 0;
  if (failure) {
    process.stderr.write(`[dev] Startup failed. ${failure}\n`);
    await stopAll([...state.children]);
    return 1;
  }

  for (const line of availableLines()) process.stdout.write(`[dev] ${line}\n`);
  await Promise.race(state.children.map((child) => child.exited));
  if (state.shuttingDown) return 0;
  const crashed = state.children.find((child) => child.exitCode !== null);
  process.stderr.write(
    `[dev] ${crashed?.name ?? "a service"} stopped (exit ${crashed?.exitCode ?? 1}). Stopping the other services.\n`,
  );
  await stopAll([...state.children]);
  return crashed?.exitCode && crashed.exitCode !== 0 ? crashed.exitCode : 1;
}

if (import.meta.main) {
  process.on("SIGINT", () => requestShutdown("SIGINT"));
  process.on("SIGTERM", () => requestShutdown("SIGTERM"));
  process.on("SIGHUP", () => requestShutdown("SIGHUP"));
  const root = path.resolve(import.meta.dirname, "../..");
  run(root)
    .then((code) => {
      if (!state.shuttingDown) process.exit(code);
    })
    .catch((error: unknown) => {
      process.stderr.write(`[dev] ${error instanceof Error ? error.message : "Startup failed."}\n`);
      void stopAll([...state.children]).then(() => process.exit(1));
    });
}
