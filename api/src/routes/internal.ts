import { sendRequestSchema, syncRequestSchema } from "@luanmonteiro/contract-api";
import type { Hono } from "hono";
import type { Dependencies } from "../dependencies";
import { syncContent } from "../domain/content";
import { domainError } from "../domain/errors";
import { dispatchSend } from "../domain/sends";
import { bodyKind, empty, internalBody, json, jsonFromRequest, parseInput, requireInternal } from "./http";

export function registerInternal(app: Hono, deps: Dependencies): void {
  app.put("/api/internal/content", async (context) => {
    await requireInternal(context.req.raw, deps);
    if (bodyKind(context.req.raw) !== "json") {
      throw domainError("invalid_input", "The request has invalid fields.");
    }
    const request = parseInput(syncRequestSchema, jsonFromRequest(await internalBody(context.req.raw)));
    await syncContent(deps, request);
    return empty(204);
  });

  app.post("/api/internal/newsletter/sends", async (context) => {
    await requireInternal(context.req.raw, deps);
    if (bodyKind(context.req.raw) !== "json") {
      throw domainError("invalid_input", "The request has invalid fields.");
    }
    const request = parseInput(sendRequestSchema, jsonFromRequest(await internalBody(context.req.raw)));
    const summary = await dispatchSend(deps, request);
    return json(summary, 200);
  });
}
