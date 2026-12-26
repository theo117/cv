import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { createAiClient, streamReply } from "@/lib/ai/client";
import { MAX_MESSAGE_LENGTH } from "@/lib/ai/config";
import { AiClientError } from "@/lib/ai/errors";
import type { AiErrorCode, ChatTurn } from "@/lib/ai/types";
import type { Message, MessageStatus } from "./types";

type Action =
  | { type: "ask"; id: number; content: string }
  | { type: "retry"; id: number }
  | { type: "append"; id: number; text: string }
  | { type: "finish"; id: number; status: MessageStatus; error?: AiErrorCode; retryAfter?: number }
  | { type: "clear" };

const HISTORY_LIMIT = 10;

function reducer(messages: Message[], action: Action): Message[] {
  switch (action.type) {
    case "ask":
      return [
        ...messages,
        { id: action.id - 1, role: "user", content: action.content, status: "complete" },
        { id: action.id, role: "assistant", content: "", status: "waiting" },
      ];
    case "retry":
      return messages.map(message => message.id === action.id
        ? { id: message.id, role: "assistant", content: "", status: "waiting" } : message);
    case "append":
      return messages.map(message => message.id === action.id
        ? { ...message, content: message.content + action.text, status: "streaming" } : message);
    case "finish":
      return messages.map(message => message.id === action.id
        ? { ...message, status: action.status, error: action.error, retryAfter: action.retryAfter } : message);
    case "clear":
      return [];
  }
}

/** Finished question and answer pairs only, so a failed attempt never becomes context. */
function toHistory(messages: Message[]): ChatTurn[] {
  return messages.flatMap((message, index) => {
    const question = messages[index - 1];
    if (message.role !== "assistant" || message.status !== "complete" || !question) return [];
    return [
      { role: question.role, content: question.content },
      { role: message.role, content: message.content },
    ];
  }).slice(-HISTORY_LIMIT);
}

/**
 * Owns the conversation. It lives in React memory only: nothing is written to
 * storage, and it disappears when the visitor leaves the page.
 */
export function useConversation(onReply: () => void) {
  const [client] = useState(createAiClient);
  const [messages, dispatch] = useReducer(reducer, []);
  const [busy, setBusy] = useState(false);
  // A ref, not state: it must block a second submit before React re-renders.
  const request = useRef<AbortController | null>(null);
  const lastId = useRef(0);

  // Lets `retry` read the conversation without changing identity on every word.
  const latest = useRef(messages);
  useEffect(() => { latest.current = messages; }, [messages]);

  const stop = useCallback(() => request.current?.abort(), []);
  useEffect(() => stop, [stop]);

  const run = useCallback(async (id: number, message: string, history: ChatTurn[]) => {
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    let status: MessageStatus = "complete";
    let failure: AiClientError | undefined;
    try {
      for await (const text of streamReply(client, { message, history }, { signal: controller.signal })) {
        dispatch({ type: "append", id, text });
      }
      if (controller.signal.aborted) status = "stopped";
    } catch (reason) {
      status = "failed";
      failure = reason instanceof AiClientError ? reason : new AiClientError("unavailable");
    }
    dispatch({ type: "finish", id, status, error: failure?.code, retryAfter: failure?.retryAfter });
    // "New conversation" may already have started another request.
    if (request.current === controller) {
      request.current = null;
      setBusy(false);
    }
    if (status !== "stopped") onReply();
  }, [client, onReply]);

  /** Returns false when the message was not accepted, so the draft can be kept. */
  function ask(input: string) {
    const content = input.trim();
    if (!content || content.length > MAX_MESSAGE_LENGTH || request.current) return false;
    lastId.current += 2;
    dispatch({ type: "ask", id: lastId.current, content });
    void run(lastId.current, content, toHistory(messages));
    return true;
  }

  const retry = useCallback((id: number) => {
    const index = latest.current.findIndex(message => message.id === id);
    if (index < 1 || request.current) return;
    dispatch({ type: "retry", id });
    void run(id, latest.current[index - 1].content, toHistory(latest.current.slice(0, index - 1)));
  }, [run]);

  function clear() {
    stop();
    request.current = null;
    setBusy(false);
    dispatch({ type: "clear" });
  }

  return { mode: client.mode, messages, busy, ask, retry, stop, clear };
}
