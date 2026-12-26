import { chatEndpoint, isLiveMode } from "./config";
import { AiClientError } from "./errors";
import { createHttpClient } from "./http-client";
import { createMockClient } from "./mock-client";
import type { AiClient, ChatRequest } from "./types";

/** The single place that chooses an AI service. See docs/AI_ASSISTANT.md, "Run it". */
export function createAiClient(): AiClient {
  if (isLiveMode()) return createHttpClient(chatEndpoint());
  return createMockClient({ allowSimulatedFailures: process.env.NODE_ENV !== "production" });
}

type StreamOptions = { signal: AbortSignal; idleTimeoutMs?: number };

/**
 * Rules that apply to every client: give up when the service goes quiet, reject
 * empty replies, and turn unknown exceptions into one known error type.
 * If the caller aborts, the stream simply ends; check `signal.aborted`.
 */
export async function* streamReply(
  client: AiClient,
  request: ChatRequest,
  { signal, idleTimeoutMs = 30_000 }: StreamOptions,
): AsyncGenerator<string, void, void> {
  const controller = new AbortController();
  const forwardAbort = () => controller.abort();
  signal.addEventListener("abort", forwardAbort, { once: true });
  if (signal.aborted) forwardAbort();

  let timer: ReturnType<typeof setTimeout> | undefined;
  let timedOut = false;
  // Measures silence, not total time, so a slow but steady reply is never cut off.
  const restartTimer = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, idleTimeoutMs);
  };

  let hasText = false;
  let failure: AiClientError | undefined;
  try {
    restartTimer();
    for await (const chunk of client.send(request, controller.signal)) {
      if (controller.signal.aborted) break;
      restartTimer();
      if (!chunk) continue;
      hasText ||= chunk.trim() !== "";
      yield chunk;
    }
  } catch (error) {
    failure = error instanceof AiClientError ? error : new AiClientError("unavailable");
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", forwardAbort);
    // Also reached when the consumer stops reading early: release the request.
    controller.abort();
  }

  if (signal.aborted) return;
  if (timedOut) throw new AiClientError("timeout");
  if (failure) throw failure;
  if (!hasText) throw new AiClientError("empty");
}
