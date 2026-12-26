import type { AiErrorCode } from "./types";

export class AiClientError extends Error {
  readonly code: AiErrorCode;
  /** Seconds the service asked us to wait before trying again. */
  readonly retryAfter?: number;

  constructor(code: AiErrorCode, retryAfter?: number) {
    super(`AI service error: ${code}`);
    this.name = "AiClientError";
    this.code = code;
    this.retryAfter = retryAfter;
  }
}
