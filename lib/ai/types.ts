/** One finished message, in the shape the future API expects in `history`. */
export type ChatTurn = { role: "user" | "assistant"; content: string };

export type ChatRequest = { message: string; history: ChatTurn[] };

export type AiErrorCode = "unavailable" | "busy" | "timeout" | "rate-limited" | "rejected" | "network" | "empty";

/**
 * The only contract between the chat UI and an AI service.
 *
 * `send` yields pieces of the reply as they arrive. It must stop promptly when
 * `signal` aborts, and throw `AiClientError` for failures it can identify.
 */
export interface AiClient {
  /** "demo" replies are prepared answers; the UI labels them as such. */
  readonly mode: "demo" | "live";
  send(request: ChatRequest, signal: AbortSignal): AsyncIterable<string>;
}
