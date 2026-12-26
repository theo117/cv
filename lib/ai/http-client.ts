import { AiClientError } from "./errors";
import { readEvents } from "./sse";
import type { AiClient, AiErrorCode, ChatTurn } from "./types";

// Limits from the backend's docs/API_CONTRACT.md. It refuses anything larger.
const MAX_HISTORY_TURNS = 10;
const MAX_TURN_LENGTH = 2_000;

/** The backend reports failures the same way before a stream (HTTP) and during one (an event). */
function toError(status: unknown, code: unknown, retryAfter: unknown) {
  let result: AiErrorCode = "unavailable";
  if (code === "at_capacity") result = "busy";
  else if (status === 429) result = "rate-limited";
  else if (status === 408 || status === 504) result = "timeout";
  else if (status === 413 || status === 422) result = "rejected";
  const seconds = Number(retryAfter);
  return new AiClientError(result, seconds > 0 ? Math.ceil(seconds) : undefined);
}

function parseObject(json: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(json);
    if (value && typeof value === "object") return value as Record<string, unknown>;
  } catch {
    // Handled below, together with valid JSON that is not an object.
  }
  throw new AiClientError("unavailable");
}

async function responseError(response: Response) {
  const body = await response.json().catch(() => null);
  return toError(response.status, body?.error?.code, response.headers.get("Retry-After"));
}

function trimHistory(history: ChatTurn[]): ChatTurn[] {
  return history.slice(-MAX_HISTORY_TURNS).map(({ role, content }) => ({
    role,
    // Array.from counts whole characters, so an emoji is never cut in half.
    content: content.length > MAX_TURN_LENGTH ? Array.from(content).slice(0, MAX_TURN_LENGTH).join("") : content,
  }));
}

/**
 * Live client for the FastAPI backend. Every failure is reported as a failure:
 * there is no fallback to the demo answers. Without an address, every question
 * fails, so a missing setting is visible too.
 */
export function createHttpClient(endpoint: string | null): AiClient {
  return {
    mode: "live",
    async *send({ message, history }, signal) {
      if (!endpoint) throw new AiClientError("unavailable");
      const networkError = () => { throw new AiClientError("network"); };
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history: trimHistory(history), stream: true }),
        credentials: "omit",
        cache: "no-store",
        signal,
      }).catch(networkError);
      if (!response.ok) throw await responseError(response);
      if (!response.body || !response.headers.get("Content-Type")?.startsWith("text/event-stream")) {
        response.body?.cancel().catch(() => {});
        throw new AiClientError("unavailable");
      }

      const events = readEvents(response.body);
      try {
        while (true) {
          const next = await events.next().catch(networkError);
          if (next.done) throw new AiClientError("network"); // Cut off before "done" or "error".
          const { event, data } = next.value;
          if (event === "done") return;
          if (event === "error") {
            const { status, code, retry_after } = parseObject(data);
            throw toError(status, code, retry_after);
          }
          if (event === "delta") {
            const { text } = parseObject(data);
            if (typeof text !== "string") throw new AiClientError("unavailable");
            yield text;
          }
          // No text, but proof that the server is still working on it: an empty
          // piece restarts the silence timer in `streamReply`.
          if (event === "ping" || event === "meta") yield "";
        }
      } finally {
        await events.return();
      }
    },
  };
}
