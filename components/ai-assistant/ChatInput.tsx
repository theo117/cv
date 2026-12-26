import { ArrowUp, Square } from "lucide-react";
import { type FormEvent, type KeyboardEvent, type RefObject, useLayoutEffect, useState } from "react";
import { MAX_MESSAGE_LENGTH } from "@/lib/ai/config";
import styles from "./ChatPanel.module.css";

type Props = {
  ref: RefObject<HTMLTextAreaElement | null>;
  busy: boolean;
  onSend: (text: string) => boolean;
  onStop: () => void;
};

export default function ChatInput({ ref, busy, onSend, onStop }: Props) {
  const [draft, setDraft] = useState("");

  // Grow with the text; the CSS max-height decides when to scroll instead.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [draft, ref]);

  function send(event?: FormEvent) {
    event?.preventDefault();
    if (onSend(draft)) setDraft("");
  }

  function onKeyDown(event: KeyboardEvent) {
    // Enter also confirms a suggestion in input methods such as Japanese.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  }

  return (
    <form className={styles.composer} onSubmit={send}>
      <textarea
        ref={ref}
        rows={1}
        value={draft}
        maxLength={MAX_MESSAGE_LENGTH}
        placeholder="Ask about Theodore"
        aria-label="Your question"
        aria-describedby="ask-theo-count"
        enterKeyHint="send"
        onChange={event => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {/* Same element for both jobs, so keyboard focus is not lost on sending. */}
      <button
        type="button"
        className={styles.send}
        disabled={!busy && !draft.trim()}
        aria-label={busy ? "Stop reply" : "Send question"}
        // The second click of a double click must not stop what the first one sent.
        onClick={event => { if (!busy) send(); else if (event.detail < 2) onStop(); }}
      >
        {busy ? <Square size={13} fill="currentColor" aria-hidden="true" /> : <ArrowUp size={18} aria-hidden="true" />}
      </button>
      <span id="ask-theo-count" className={styles.count} data-near={draft.length >= MAX_MESSAGE_LENGTH - 100}>
        {draft.length}/{MAX_MESSAGE_LENGTH}<span className={styles.srOnly}> characters</span>
      </span>
    </form>
  );
}
