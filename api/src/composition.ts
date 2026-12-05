import {
  createContentCatalogSql,
  createRateLimiterSql,
  createRatingStoreSql,
  createSubscriberStoreSql,
} from "./adapters/sql/repositories";
import type { SqlExecutor } from "./adapters/sql/executor";
import type { Config } from "./config";
import type { Dependencies } from "./dependencies";
import type { EmailSender } from "./domain/ports";
import { requestIp } from "./platform/network";

export function compose(
  executor: SqlExecutor,
  sender: EmailSender,
  config: Config,
  options?: { now?: () => Date; ipOf?: (request: Request) => string },
): Dependencies {
  return {
    now: options?.now ?? (() => new Date()),
    origin: config.origin,
    origins: config.origins,
    votesPerHour: config.votesPerHour,
    subscriptionsPerHour: config.subscriptionsPerHour,
    batchSize: config.batchSize,
    internalToken: config.internalToken,
    rateLimitSecret: config.rateLimitSecret,
    emailSecret: config.emailSecret,
    authorEmail: config.authorEmail,
    ipOf: options?.ipOf ?? requestIp,
    catalog: createContentCatalogSql(executor),
    ratings: createRatingStoreSql(executor),
    limiter: createRateLimiterSql(executor),
    subscribers: createSubscriberStoreSql(executor),
    sender,
  };
}
