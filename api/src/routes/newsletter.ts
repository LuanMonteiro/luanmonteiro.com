import {
  EMAIL_CHECK_PATH,
  confirmationRequestSchema,
  subscriptionRequestSchema,
} from "@luanmonteiro/contract-api";
import type { Hono } from "hono";
import { senderByName } from "../adapters/email/select";
import type { Dependencies } from "../dependencies";
import { domainError } from "../domain/errors";
import { confirm, subscribe, unsubscribe } from "../domain/newsletter";
import type { EmailSender } from "../domain/ports";
import { processWebhook } from "../domain/webhooks";
import {
  bodyKind,
  empty,
  formFromRequest,
  internalBody,
  jsonFromRequest,
  parseInput,
  publicBody,
  requireOrigin,
} from "./http";

export function registerNewsletter(app: Hono, deps: Dependencies): void {
  app.post("/api/newsletter/subscriptions", async (context) => {
    requireOrigin(context.req.raw, deps.origins);
    const kind = bodyKind(context.req.raw);
    if (kind !== "json" && kind !== "form") {
      throw domainError("invalid_input", "The request has invalid fields.");
    }
    const text = await publicBody(context.req.raw);
    const raw = kind === "json" ? jsonFromRequest(text) : formFromRequest(text);
    const request = parseInput(subscriptionRequestSchema, raw);
    await subscribe(deps, {
      email: request.email,
      consent: request.consent,
      website: request.website,
      ip: deps.ipOf(context.req.raw),
    });
    if (kind === "form") return empty(303, { location: EMAIL_CHECK_PATH });
    return empty(202);
  });

  app.post("/api/newsletter/confirmation", async (context) => {
    requireOrigin(context.req.raw, deps.origins);
    if (bodyKind(context.req.raw) !== "json") {
      throw domainError("invalid_input", "The request has invalid fields.");
    }
    const request = parseInput(confirmationRequestSchema, jsonFromRequest(await publicBody(context.req.raw)));
    await confirm(deps, request.token);
    return empty(200);
  });

  app.post("/api/newsletter/unsubscribe", async (context) => {
    await publicBody(context.req.raw);
    const token = context.req.query("token") ?? "";
    await unsubscribe(deps, token);
    return empty(200);
  });

  app.post("/api/newsletter/webhooks/:provider", async (context) => {
    const name = context.req.param("provider") ?? "";
    const sender = resolveSender(deps, name);
    if (!sender) throw domainError("not_found", "Resource not found.");
    const result = await sender.interpretWebhook({
      body: await internalBody(context.req.raw),
      headers: context.req.raw.headers,
      now: deps.now(),
    });
    if (result.type === "unauthenticated") {
      throw domainError("unauthorized", "Missing or invalid credential.");
    }
    if (result.type === "unsupported") {
      throw domainError("not_found", "Resource not found.");
    }
    await processWebhook(deps, {
      provider: name,
      eventId: result.eventId,
      ...(result.timestamp !== undefined ? { timestamp: result.timestamp } : {}),
      events: result.events,
    });
    return empty(204);
  });
}

function resolveSender(deps: Dependencies, name: string): EmailSender | null {
  if (deps.sender.name === name) return deps.sender;
  return senderByName(name);
}
