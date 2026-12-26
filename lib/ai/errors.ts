import type { AiErrorCode } from "./types";

export class AiClientError extends Error {
  readonly code: AiErrorCode;

  constructor(code: AiErrorCode) {
    super(`AI service error: ${code}`);
    this.name = "AiClientError";
    this.code = code;
  }
}
