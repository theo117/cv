import type { Message } from "./types";

const errorText: Record<NonNullable<Message["error"]>, string> = {
  unavailable: "The assistant is temporarily unavailable.",
  busy: "The assistant is busy with other questions.",
  timeout: "The reply took too long.",
  "rate-limited": "Too many questions in a short time. Please wait a moment.",
  rejected: "That question could not be processed. Please try rewording it.",
  network: "There seems to be a connection problem.",
  empty: "No answer came back.",
};

export function describeError({ error = "unavailable", retryAfter }: Pick<Message, "error" | "retryAfter">) {
  const wait = retryAfter ? ` You can try again in ${retryAfter} ${retryAfter === 1 ? "second" : "seconds"}.` : "";
  return errorText[error] + wait;
}
