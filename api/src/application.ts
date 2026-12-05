import { Hono } from "hono";
import type { Dependencies } from "./dependencies";
import { DomainError } from "./domain/errors";
import { record } from "./domain/log";
import { errorResponse, unexpectedResponse } from "./routes/http";
import { registerInternal } from "./routes/internal";
import { registerNewsletter } from "./routes/newsletter";
import { registerRatings } from "./routes/ratings";

export function createApplication(deps: Dependencies): Hono {
  const app = new Hono({ strict: true });

  app.onError((error) => {
    if (error instanceof DomainError) return errorResponse(error);
    record("unhandled_error", { class: error instanceof Error ? error.name : "unknown" });
    return unexpectedResponse();
  });

  app.notFound(() => errorResponse(new DomainError("not_found", "Resource not found.")));

  registerRatings(app, deps);
  registerNewsletter(app, deps);
  registerInternal(app, deps);
  return app;
}
