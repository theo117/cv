import { AiClientError } from "./errors";
import { answerQuestion } from "./mock-answers";
import type { AiClient, AiErrorCode } from "./types";

type MockOptions = {
  /** Wait before the first word, in milliseconds. */
  thinkingMs?: number;
  /** Wait between words, in milliseconds. */
  wordMs?: number;
  /** Lets developers type "/fail timeout" to see an error state. */
  allowSimulatedFailures?: boolean;
};

const failures: readonly AiErrorCode[] = ["unavailable", "timeout", "rate-limited", "network", "empty"];

/** Resolves after `ms`, or straight away when aborted, and never leaves a timer behind. */
function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>(resolve => {
    if (signal.aborted) return resolve();
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
  });
}

/** Demo client: prepared answers, streamed word by word. No model and no network. */
export function createMockClient({ thinkingMs = 650, wordMs = 28, allowSimulatedFailures = false }: MockOptions = {}): AiClient {
  return {
    mode: "demo",
    async *send({ message, history }, signal) {
      await pause(thinkingMs, signal);
      if (signal.aborted) return;

      const failure = allowSimulatedFailures && failures.find(code => message.trim() === `/fail ${code}`);
      if (failure === "empty") return;
      if (failure) throw new AiClientError(failure);

      // Keep the whitespace with each word so the pieces join back up exactly.
      for (const word of answerQuestion(message, history).match(/\s*\S+/g) ?? []) {
        if (signal.aborted) return;
        yield word;
        await pause(wordMs, signal);
      }
    },
  };
}
