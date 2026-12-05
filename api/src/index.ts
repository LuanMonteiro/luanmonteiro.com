import { createApplication } from "./application";
import { type Environment, createDependenciesFromEnv } from "./platform/environment";
import { onSchedule } from "./scheduling";

const worker = {
  async fetch(request: Request, env: Environment, ctx: ExecutionContext): Promise<Response> {
    return createApplication(createDependenciesFromEnv(env)).fetch(request, env, ctx);
  },
  async scheduled(_controller: ScheduledController, env: Environment, ctx: ExecutionContext): Promise<void> {
    const deps = createDependenciesFromEnv(env);
    ctx.waitUntil(onSchedule(deps));
  },
};

export default worker;
