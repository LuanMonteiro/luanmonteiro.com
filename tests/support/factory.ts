import { compose } from "../../api/src/composition";
import type { Config } from "../../api/src/config";
import type { Dependencies } from "../../api/src/dependencies";
import type { EmailSender } from "../../api/src/domain/ports";
import {
  createMemoryCatalog,
  createMemoryLimiter,
  createMemoryRatings,
  createMemorySubscribers,
  createRecorder,
  type EmailRecorder,
} from "./memory";
import { openSqlite } from "./sqlite";

export interface Clock {
  current: Date;
}

export interface Context {
  deps: Dependencies;
  recorder: EmailRecorder;
  clock: Clock;
  close(): void;
}

export function testConfig(): Config {
  return {
    origin: "https://luanmonteiro.com",
    origins: ["https://luanmonteiro.com", "http://127.0.0.1:8080"],
    votesPerHour: 10,
    subscriptionsPerHour: 5,
    batchSize: 50,
    internalToken: "internal-test-token",
    rateLimitSecret: "rate-limit-test-secret",
    emailSecret: "email-test-secret",
    authorEmail: "author@example.com",
    emailProvider: "log",
  };
}

function depsFrom(sender: EmailSender, clock: Clock): Dependencies {
  const config = testConfig();
  return {
    now: () => clock.current,
    origin: config.origin,
    origins: config.origins,
    votesPerHour: config.votesPerHour,
    subscriptionsPerHour: config.subscriptionsPerHour,
    batchSize: config.batchSize,
    internalToken: config.internalToken,
    rateLimitSecret: config.rateLimitSecret,
    emailSecret: config.emailSecret,
    authorEmail: config.authorEmail,
    ipOf: () => "203.0.113.10",
    catalog: createMemoryCatalog(),
    ratings: createMemoryRatings(),
    limiter: createMemoryLimiter(),
    subscribers: createMemorySubscribers(),
    sender,
  };
}

export function createMemoryContext(recorder = createRecorder()): Context {
  const clock: Clock = { current: new Date("2026-12-03T15:00:00.000Z") };
  return {
    deps: depsFrom(recorder, clock),
    recorder,
    clock,
    close() {},
  };
}

export function createSqliteContext(recorder = createRecorder()): Context {
  const clock: Clock = { current: new Date("2026-12-03T15:00:00.000Z") };
  const opened = openSqlite();
  const config = testConfig();
  const deps = compose(opened.executor, recorder, config, {
    now: () => clock.current,
    ipOf: () => "203.0.113.10",
  });
  return { deps, recorder, clock, close: opened.close };
}
