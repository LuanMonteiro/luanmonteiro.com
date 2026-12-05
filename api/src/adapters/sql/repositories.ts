import type {
  ContentCatalog,
  DeliveryStatus,
  RatingStore,
  RateLimiter,
  RegisteredContent,
  Send,
  Subscriber,
  SubscriberStore,
  Suppression,
  SuppressionReason,
} from "../../domain/ports";
import type { SqlExecutor } from "./executor";

function text(value: unknown): string {
  if (typeof value !== "string") throw new Error("Invalid text column.");
  return value;
}

function textOrNull(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return text(value);
}

function integer(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value)) throw new Error("Invalid numeric column.");
  return value;
}

function flag(value: unknown): boolean {
  return integer(value) === 1;
}

function subscriberStatus(value: unknown): Subscriber["status"] {
  const status = text(value);
  if (status !== "pending" && status !== "active") throw new Error("Invalid subscriber status.");
  return status;
}

function reason(value: unknown): SuppressionReason {
  const parsed = text(value);
  if (parsed !== "unsubscribe" && parsed !== "hard_bounce" && parsed !== "complaint") {
    throw new Error("Invalid suppression reason.");
  }
  return parsed;
}

function sendStatus(value: unknown): Send["status"] {
  const status = text(value);
  if (status !== "in_progress" && status !== "completed") throw new Error("Invalid send status.");
  return status;
}

function duplicateEmail(error: unknown): boolean {
  return error instanceof Error && error.message.includes("UNIQUE constraint failed: subscribers.email");
}

function duplicateEvent(error: unknown): boolean {
  return error instanceof Error && error.message.includes("UNIQUE constraint failed: webhook_events");
}

function mapSubscriber(row: Record<string, unknown>): Subscriber {
  return {
    id: text(row.id),
    email: text(row.email),
    status: subscriberStatus(row.status),
    confirmationHash: textOrNull(row.confirmation_hash),
    confirmationExpiresAt: textOrNull(row.confirmation_expires_at),
    consentVersion: text(row.consent_version),
    createdAt: text(row.created_at),
    confirmedAt: textOrNull(row.confirmed_at),
  };
}

function mapSend(row: Record<string, unknown>): Send {
  return {
    edition: text(row.edition),
    contentHash: text(row.content_hash),
    status: sendStatus(row.status),
    total: integer(row.total),
    sent: integer(row.sent),
    createdAt: text(row.created_at),
    completedAt: textOrNull(row.completed_at),
  };
}

export function createContentCatalogSql(executor: SqlExecutor): ContentCatalog {
  return {
    async get(id) {
      const rows = await executor.query("SELECT id, rateable, active FROM contents WHERE id = ?", [id]);
      const row = rows[0];
      if (!row) return null;
      const content: RegisteredContent = {
        id: text(row.id),
        rateable: flag(row.rateable),
        active: flag(row.active),
      };
      return content;
    },
    async replace(version, contents, when) {
      await executor.batch([
        {
          sql: "UPDATE contents SET active = 0, version = ?, updated_at = ?",
          parameters: [version, when],
        },
        ...contents.map((content) => ({
          sql: `INSERT INTO contents (id, rateable, active, version, updated_at)
                VALUES (?, ?, 1, ?, ?)
                ON CONFLICT (id) DO UPDATE SET
                  rateable = excluded.rateable,
                  active = 1,
                  version = excluded.version,
                  updated_at = excluded.updated_at`,
          parameters: [content.id, content.rateable ? 1 : 0, version, when],
        })),
      ]);
    },
  };
}

export function createRatingStoreSql(executor: SqlExecutor): RatingStore {
  return {
    async save(contentId, readerHash, score, when) {
      await executor.execute(
        `INSERT INTO ratings (content_id, reader_hash, score, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT (content_id, reader_hash) DO UPDATE SET
           score = excluded.score,
           updated_at = excluded.updated_at`,
        [contentId, readerHash, score, when, when],
      );
    },
    async aggregate(contentId) {
      const rows = await executor.query<{ total: number; sum: number | null }>(
        "SELECT COUNT(*) AS total, COALESCE(SUM(score), 0) AS sum FROM ratings WHERE content_id = ?",
        [contentId],
      );
      const row = rows[0];
      return { total: integer(row?.total ?? 0), sum: integer(row?.sum ?? 0) };
    },
  };
}

export function createRateLimiterSql(executor: SqlExecutor): RateLimiter {
  return {
    async consume(key, limit, now, expiresAt) {
      const rows = await executor.query<{ hits: number; expires_at: string }>(
        `INSERT INTO rate_limits (key, hits, expires_at)
         VALUES (?, 1, ?)
         ON CONFLICT (key) DO UPDATE SET
           hits = CASE WHEN rate_limits.expires_at <= ? THEN 1 ELSE rate_limits.hits + 1 END,
           expires_at = CASE WHEN rate_limits.expires_at <= ? THEN excluded.expires_at ELSE rate_limits.expires_at END
         RETURNING hits, expires_at`,
        [key, expiresAt, now, now],
      );
      const row = rows[0];
      if (!row) throw new Error("Rate-limit counter returned nothing.");
      const hits = integer(row.hits);
      return { allowed: hits <= limit, expiresAt: text(row.expires_at) };
    },
    async removeExpired(now) {
      return executor.execute("DELETE FROM rate_limits WHERE expires_at <= ?", [now]);
    },
  };
}

export function createSubscriberStoreSql(executor: SqlExecutor): SubscriberStore {
  return {
    async findByEmail(email) {
      const rows = await executor.query("SELECT * FROM subscribers WHERE email = ?", [email]);
      return rows[0] ? mapSubscriber(rows[0]) : null;
    },
    async findById(id) {
      const rows = await executor.query("SELECT * FROM subscribers WHERE id = ?", [id]);
      return rows[0] ? mapSubscriber(rows[0]) : null;
    },
    async findByConfirmation(hash) {
      const rows = await executor.query("SELECT * FROM subscribers WHERE confirmation_hash = ?", [hash]);
      return rows[0] ? mapSubscriber(rows[0]) : null;
    },
    async insert(subscriber) {
      try {
        await executor.execute(
          `INSERT INTO subscribers (
             id, email, status, confirmation_hash, confirmation_expires_at, consent_version, created_at, confirmed_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            subscriber.id,
            subscriber.email,
            subscriber.status,
            subscriber.confirmationHash,
            subscriber.confirmationExpiresAt,
            subscriber.consentVersion,
            subscriber.createdAt,
            subscriber.confirmedAt,
          ],
        );
        return "ok";
      } catch (error) {
        if (duplicateEmail(error)) return "duplicate_email";
        throw error;
      }
    },
    async replacePending(subscriber) {
      await executor.execute(
        `UPDATE subscribers SET
           email = ?,
           status = 'pending',
           confirmation_hash = ?,
           confirmation_expires_at = ?,
           consent_version = ?,
           confirmed_at = NULL
         WHERE id = ?`,
        [
          subscriber.email,
          subscriber.confirmationHash,
          subscriber.confirmationExpiresAt,
          subscriber.consentVersion,
          subscriber.id,
        ],
      );
    },
    async confirm(id, when) {
      await executor.execute("UPDATE subscribers SET status = 'active', confirmed_at = ? WHERE id = ?", [when, id]);
    },
    async remove(id) {
      await executor.execute("DELETE FROM subscribers WHERE id = ?", [id]);
    },
    async findSuppression(hmac) {
      const rows = await executor.query("SELECT reason, created_at FROM suppressions WHERE email_hmac = ?", [hmac]);
      const row = rows[0];
      if (!row) return null;
      const suppression: Suppression = { reason: reason(row.reason), createdAt: text(row.created_at) };
      return suppression;
    },
    async suppress(hmac, nextReason, when) {
      await executor.execute(
        `INSERT INTO suppressions (email_hmac, reason, created_at)
         VALUES (?, ?, ?)
         ON CONFLICT (email_hmac) DO UPDATE SET
           reason = CASE
             WHEN suppressions.reason IN ('hard_bounce', 'complaint') THEN suppressions.reason
             ELSE excluded.reason
           END`,
        [hmac, nextReason, when],
      );
    },
    async removeUnsubscribeSuppression(hmac) {
      await executor.execute("DELETE FROM suppressions WHERE email_hmac = ? AND reason = 'unsubscribe'", [hmac]);
    },
    async findSend(edition) {
      const rows = await executor.query("SELECT * FROM sends WHERE edition = ?", [edition]);
      return rows[0] ? mapSend(rows[0]) : null;
    },
    async createSend(send) {
      try {
        await executor.execute(
          `INSERT INTO sends (edition, content_hash, status, total, sent, created_at, completed_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [send.edition, send.contentHash, send.status, send.total, send.sent, send.createdAt, send.completedAt],
        );
        return "ok";
      } catch (error) {
        if (error instanceof Error && error.message.includes("UNIQUE constraint failed: sends.edition")) return "existing";
        throw error;
      }
    },
    async updateSend(send) {
      await executor.execute(
        "UPDATE sends SET status = ?, total = ?, sent = ?, completed_at = ? WHERE edition = ?",
        [send.status, send.total, send.sent, send.completedAt, send.edition],
      );
    },
    async ensureSending(edition, subscriberId, when) {
      await executor.execute(
        `INSERT INTO deliveries (edition, subscriber_id, status, provider_id, updated_at)
         VALUES (?, ?, 'sending', NULL, ?)
         ON CONFLICT (edition, subscriber_id) DO UPDATE SET updated_at = excluded.updated_at
         WHERE deliveries.status = 'sending'`,
        [edition, subscriberId, when],
      );
    },
    async updateDelivery(edition, subscriberId, status: DeliveryStatus, providerId, when) {
      await executor.execute(
        "UPDATE deliveries SET status = ?, provider_id = ?, updated_at = ? WHERE edition = ? AND subscriber_id = ?",
        [status, providerId, when, edition, subscriberId],
      );
    },
    async markSendingForReview(edition, when) {
      await executor.execute(
        "UPDATE deliveries SET status = 'review', updated_at = ? WHERE edition = ? AND status = 'sending'",
        [when, edition],
      );
    },
    async listForSend(edition, limit) {
      const rows = await executor.query<{ id: string; email: string }>(
        `SELECT s.id AS id, s.email AS email
         FROM subscribers AS s
         LEFT JOIN deliveries AS d ON d.edition = ? AND d.subscriber_id = s.id
         WHERE s.status = 'active' AND (d.subscriber_id IS NULL OR d.status = 'sending')
         ORDER BY s.id
         LIMIT ?`,
        [edition, limit],
      );
      return rows.map((row) => ({ id: text(row.id), email: text(row.email) }));
    },
    async countSent(edition) {
      return count(executor, "SELECT COUNT(*) AS total FROM deliveries WHERE edition = ? AND status = 'sent'", [edition]);
    },
    async countPending(edition) {
      return count(
        executor,
        `SELECT COUNT(*) AS total
         FROM subscribers AS s
         LEFT JOIN deliveries AS d ON d.edition = ? AND d.subscriber_id = s.id
         WHERE s.status = 'active' AND (d.subscriber_id IS NULL OR d.status = 'sending')`,
        [edition],
      );
    },
    async countActive() {
      return count(executor, "SELECT COUNT(*) AS total FROM subscribers WHERE status = 'active'");
    },
    async eventProcessed(provider, eventId) {
      const total = await count(
        executor,
        "SELECT COUNT(*) AS total FROM webhook_events WHERE provider = ? AND event_id = ?",
        [provider, eventId],
      );
      return total > 0;
    },
    async recordEvent(provider, eventId, when) {
      try {
        await executor.execute(
          "INSERT INTO webhook_events (provider, event_id, received_at) VALUES (?, ?, ?)",
          [provider, eventId, when],
        );
        return "ok";
      } catch (error) {
        if (duplicateEvent(error)) return "duplicate";
        throw error;
      }
    },
    async removeExpiredPending(now) {
      return executor.execute(
        `DELETE FROM subscribers
         WHERE status = 'pending' AND confirmation_expires_at IS NOT NULL AND confirmation_expires_at <= ?`,
        [now],
      );
    },
    async removeDeliveriesBefore(limitIso) {
      return executor.execute(
        `DELETE FROM deliveries
         WHERE edition IN (
           SELECT edition FROM sends
           WHERE status = 'completed' AND completed_at IS NOT NULL AND completed_at <= ?
         )`,
        [limitIso],
      );
    },
    async removeEventsBefore(limitIso) {
      return executor.execute("DELETE FROM webhook_events WHERE received_at <= ?", [limitIso]);
    },
  };
}

async function count(executor: SqlExecutor, sql: string, parameters: readonly unknown[] = []): Promise<number> {
  const rows = await executor.query<{ total: number }>(sql, parameters);
  return integer(rows[0]?.total ?? 0);
}
