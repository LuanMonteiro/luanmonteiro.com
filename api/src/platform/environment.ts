import type { D1Database } from "@cloudflare/workers-types";
import { selectSender } from "../adapters/email/select";
import { type EnvironmentVariables, readConfig } from "../config";
import { compose } from "../composition";
import type { Dependencies } from "../dependencies";
import { createD1Executor } from "./d1";

export interface Environment extends EnvironmentVariables {
  DB: D1Database;
}

export function createDependenciesFromEnv(env: Environment): Dependencies {
  const config = readConfig(env);
  return compose(createD1Executor(env.DB), selectSender(config.emailProvider), config);
}
