import { ArrowDown } from "lucide-react";
import { type KeyboardEvent, type MouseEvent, type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { suggestedQuestions } from "@/lib/ai/suggested-questions";
import profile from "@/data/professional-profile.json";
import ChatHeader from "./ChatHeader";
import ChatInput from "./ChatInput";
import ChatMessage from "./ChatMessage";
import SuggestedQuestions from "./SuggestedQuestions";
import styles from "./ChatPanel.module.css";
import { describeError } from "./error-text";
import type { Message } from "./types";
import { useConversation } from "./use-conversation";
import { FULL_SCREEN, useMediaQuery } from "./use-media-query";
import { useStickToBottom } from "./use-stick-to-bottom";

/** A question asked from the page. A new id means it has not been asked yet. */
export type Prompt = { id: number; text: string };

export type ChatPanelProps = {
  open: boolean;
  onHide: () => void;
  onReply: () => void;
  /** Whatever opened the panel; focus goes back to it. */
  opener: RefObject<HTMLElement | null>;
  prompt: Prompt | null;
};

const FOCUSABLE = "a[href], button:not(:disabled), textarea";

export default function ChatPanel({ open, onHide, onReply, opener, prompt }: ChatPanelProps) {
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const { mode, messages, busy, ask, retry, stop, clear } = useConversation(onReply);
  const { list, onScroll, away, scrollToEnd } = useStickToBottom(messages);
  const fullScreen = useMediaQuery(FULL_SCREEN);
  const [notice, setNotice] = useState("");

  // On touch devices focus the panel, not the input, so the keyboard stays down.
  const focusPanel = useCallback(() => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    (touch ? panel : input).current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!open) return;
    const returnTo = opener.current;
    focusPanel();
    return () => returnTo?.focus({ preventScroll: true });
  }, [open, opener, focusPanel]);

  // Full screen: hold the page still and fit the area above the on-screen keyboard.
  useEffect(() => {
    const element = panel.current;
    if (!open || !fullScreen || !element) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const viewport = window.visualViewport;
    const fit = () => {
      if (!viewport || viewport.scale > 1.01) return; // Pinch zoom, not a keyboard.
      element.style.setProperty("--visible-height", `${viewport.height}px`);
      element.style.setProperty("--visible-top", `${viewport.offsetTop}px`);
    };
    fit();
    viewport?.addEventListener("resize", fit);
    viewport?.addEventListener("scroll", fit);
    return () => {
      document.body.style.overflow = previousOverflow;
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
      element.style.removeProperty("--visible-height");
      element.style.removeProperty("--visible-top");
    };
  }, [open, fullScreen]);

  function close() {
    stop();
    onHide();
  }

  function submit(text: string) {
    if (!ask(text)) return false;
    scrollToEnd();
    focusPanel();
    return true;
  }

  // Deferred, so that a development remount does not cancel the request it starts.
  const handledPrompt = useRef(0);
  useEffect(() => {
    if (!open || !prompt || handledPrompt.current === prompt.id) return;
    const timer = setTimeout(() => {
      handledPrompt.current = prompt.id;
      submit(prompt.text);
    });
    return () => clearTimeout(timer);
  });

  // These buttons disappear or become disabled when used, so focus moves first.
  const tryAgain = useCallback((id: number) => { retry(id); focusPanel(); }, [retry, focusPanel]);
  function stopReply() {
    stop();
    focusPanel();
  }

  // A link to a section of the page is no use while the panel covers it.
  function onClick(event: MouseEvent) {
    if (fullScreen && (event.target as Element).closest('a[href*="#"]')) onHide();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      close();
    }
    // Full screen covers the page, so Tab must not wander behind it.
    if (event.key === "Tab" && fullScreen && panel.current) {
      const items = panel.current.querySelectorAll<HTMLElement>(FOCUSABLE);
      const first = items[0];
      const last = items[items.length - 1];
      const atStart = document.activeElement === first || document.activeElement === panel.current;
      if (event.shiftKey ? atStart : document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
  }

  const asked = new Set(messages.map(message => message.content));
  const unasked = suggestedQuestions.filter(question => !asked.has(question));
  const latest = messages[messages.length - 1];

  return (
    <div
      ref={panel}
      className={styles.panel}
      data-open={open}
      role="dialog"
      aria-modal={fullScreen || undefined}
      aria-labelledby="ask-theo-title"
      inert={!open}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      onClick={onClick}
    >
      <ChatHeader
        demo={mode === "demo"}
        canClear={messages.length > 0}
        onClear={() => { clear(); setNotice("New conversation started."); focusPanel(); }}
        onMinimise={onHide}
        onClose={close}
      />

      <div className={styles.conversation}>
        <div ref={list} className={styles.scroller} onScroll={onScroll}>
          <div className={styles.intro}>
            <p className={styles.greeting}>Hi, I&apos;m Theo&apos;s AI assistant.</p>
            <p className={styles.introText}>
              Ask me about Theodore&apos;s professional experience, technical skills, qualifications and software projects.
            </p>
          </div>
          {messages.length === 0 ? (
            <SuggestedQuestions questions={unasked} initial={4} onSelect={submit} />
          ) : (
            <ol className={styles.messages} aria-label="Conversation">
              {messages.map(message => (
                <ChatMessage key={message.id} message={message} canRetry={!busy} onRetry={tryAgain} onNotice={setNotice} />
              ))}
            </ol>
          )}
          {messages.length > 0 && !busy && unasked.length > 0 && (
            <SuggestedQuestions key={latest.id} questions={unasked} initial={0} onSelect={submit} />
          )}
        </div>
        {away && (
          <button type="button" className={styles.latest} onClick={() => { scrollToEnd(); focusPanel(); }}>
            Latest <ArrowDown size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <ChatInput ref={input} busy={busy} onSend={submit} onStop={stopReply} />
      <p className={styles.disclaimer}>
        {mode === "demo"
          ? "Demo mode: prepared answers, not live AI. "
          : "Your questions are sent to Theodore’s server to be answered. "}
        Responses may contain mistakes. You can verify information in the{" "}
        <a href={profile.links.cvDownload} download>CV</a>.
      </p>

      {/* Announce whole replies; reading out every streamed word would be unusable. */}
      <div className={styles.srOnly} role="status">
        {latest?.role === "assistant" && <ReplyStatus message={latest} />}
      </div>
      <div className={styles.srOnly} role="status">{notice}</div>
    </div>
  );
}

function ReplyStatus({ message }: { message: Message }) {
  const { status, content } = message;
  if (status === "waiting" || status === "streaming") return "Preparing a reply.";
  if (status === "stopped") return "Reply stopped.";
  if (status === "failed") return describeError(message);
  return `Assistant replied: ${content}`;
}
