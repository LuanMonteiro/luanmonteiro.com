import { RATING_CACHE_SECONDS, voteRequestSchema } from "@luanmonteiro/contract-api";
import type { Hono } from "hono";
import type { Dependencies } from "../dependencies";
import { domainError } from "../domain/errors";
import { readRating, vote } from "../domain/ratings";
import { bodyKind, contentIdFrom, json, jsonFromRequest, publicBody, requireOrigin, parseInput } from "./http";

export function registerRatings(app: Hono, deps: Dependencies): void {
  app.get("/api/ratings/:collection/:slug", async (context) => {
    const identifier = contentIdFrom(context.req.param("collection"), context.req.param("slug"));
    if (!identifier) throw domainError("not_found", "Content not found.");
    const aggregate = await readRating(deps, identifier);
    return json(aggregate, 200, { "cache-control": `public, max-age=${RATING_CACHE_SECONDS}` });
  });

  app.put("/api/ratings/:collection/:slug", async (context) => {
    requireOrigin(context.req.raw, deps.origins);
    const identifier = contentIdFrom(context.req.param("collection"), context.req.param("slug"));
    if (!identifier) throw domainError("not_found", "Content not found.");
    if (bodyKind(context.req.raw) !== "json") {
      throw domainError("invalid_input", "The request has invalid fields.");
    }
    const request = parseInput(voteRequestSchema, jsonFromRequest(await publicBody(context.req.raw)));
    const aggregate = await vote(deps, {
      id: identifier,
      score: request.score,
      reader: request.reader,
      ip: deps.ipOf(context.req.raw),
    });
    return json(aggregate, 200);
  });
}
