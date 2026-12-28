/** Lets any part of the page open the assistant without sharing React state with it. */
export const OPEN_ASSISTANT = "ask-theo:open";

/** Opens the assistant, and asks `question` straight away when one is given. */
export function openAssistant(question?: string) {
  window.dispatchEvent(new CustomEvent<string | undefined>(OPEN_ASSISTANT, { detail: question }));
}
