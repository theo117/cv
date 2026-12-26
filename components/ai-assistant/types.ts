import type { AiErrorCode, ChatTurn } from "@/lib/ai/types";

export type MessageStatus = "waiting" | "streaming" | "complete" | "stopped" | "failed";

export type Message = ChatTurn & {
  id: number;
  status: MessageStatus;
  error?: AiErrorCode;
  retryAfter?: number;
};
