import type { ErrorCode } from "@luanmonteiro/contract-api";

const STATUS: Record<ErrorCode, number> = {
  invalid_input: 400,
  unauthorized: 401,
  invalid_origin: 403,
  not_found: 404,
  conflict: 409,
  expired: 410,
  payload_too_large: 413,
  rate_limited: 429,
  internal_error: 500,
};

export class DomainError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly retryAfter: number | undefined;

  constructor(code: ErrorCode, message: string, retryAfter?: number) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.status = STATUS[code];
    this.retryAfter = retryAfter;
  }
}

export function domainError(code: ErrorCode, message: string, retryAfter?: number): DomainError {
  return new DomainError(code, message, retryAfter);
}
