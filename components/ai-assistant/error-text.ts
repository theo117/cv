import type { AiErrorCode } from "@/lib/ai/types";

export const errorText: Record<AiErrorCode, string> = {
  unavailable: "The assistant is temporarily unavailable.",
  timeout: "The reply took too long.",
  "rate-limited": "Too many questions in a short time. Please wait a moment.",
  network: "There seems to be a connection problem.",
  empty: "No answer came back.",
};
