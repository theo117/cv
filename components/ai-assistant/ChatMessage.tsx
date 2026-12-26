import { Check, Copy, RotateCcw } from "lucide-react";
import Link from "next/link";
import { Fragment, memo, type ReactNode, useEffect, useState } from "react";
import profile from "@/data/professional-profile.json";
import styles from "./ChatPanel.module.css";
import { errorText } from "./error-text";
import TypingIndicator from "./TypingIndicator";
import type { Message } from "./types";

type Props = {
  message: Message;
  canRetry: boolean;
  onRetry: (id: number) => void;
  onNotice: (text: string) => void;
};

/** `**bold**` becomes <strong>; everything else stays plain, escaped text. */
function inline(text: string): ReactNode[] {
  return text.split(/\*\*(.+?)\*\*/g).map((part, index) =>
    index % 2 ? <strong key={index}>{part}</strong> : <Fragment key={index}>{part}</Fragment>);
}

/**
 * Lays out paragraphs and "- " lists. Replies are only ever rendered as React
 * text, never as HTML, so markup in a reply is shown rather than run.
 */
function ReplyText({ text }: { text: string }) {
  const blocks: { bullets: boolean; lines: string[] }[] = [];
  let previousBlank = true;
  for (const line of text.split("\n")) {
    if (!line.trim()) { previousBlank = true; continue; }
    const bullet = /^\s*[-*•]\s+/.exec(line);
    const last = blocks[blocks.length - 1];
    const content = bullet ? line.slice(bullet[0].length) : line;
    if (last && !previousBlank && last.bullets === Boolean(bullet)) last.lines.push(content);
    else blocks.push({ bullets: Boolean(bullet), lines: [content] });
    previousBlank = false;
  }
  return blocks.map((block, index) => block.bullets
    ? <ul key={index}>{block.lines.map((line, item) => <li key={item}>{inline(line)}</li>)}</ul>
    : <p key={index}>{inline(block.lines.join("\n"))}</p>);
}

function CopyButton({ text, onNotice }: { text: string; onNotice: (text: string) => void }) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => { setResult(null); onNotice(""); }, 2000);
    return () => clearTimeout(timer);
  }, [result, onNotice]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setResult("copied");
      onNotice("Reply copied.");
    } catch {
      setResult("failed");
      onNotice("The reply could not be copied.");
    }
  }
  return (
    <button type="button" onClick={copy} aria-label="Copy reply">
      {result === "copied" ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      {result === "copied" ? "Copied" : result === "failed" ? "Couldn’t copy" : "Copy"}
    </button>
  );
}

/** Memoised so that streaming re-renders only the message being written. */
export default memo(function ChatMessage({ message, canRetry, onRetry, onNotice }: Props) {
  const { id, role, content, status, error } = message;
  if (role === "user") {
    return <li className={styles.question}><span className={styles.srOnly}>You asked: </span>{content}</li>;
  }
  const finished = status !== "waiting" && status !== "streaming";
  return (
    <li className={styles.reply} data-status={status}>
      <span className={styles.srOnly}>Assistant: </span>
      {status === "waiting" && <TypingIndicator />}
      {content && <ReplyText text={content} />}
      {status === "stopped" && <p className={styles.note}>{content ? "Stopped before the end." : "Stopped."}</p>}
      {status === "failed" && (
        <div className={styles.failure}>
          <p>{errorText[error ?? "unavailable"]}</p>
          <p>
            I&apos;m currently unavailable, but you can still explore Theodore&apos;s <Link href="/#work">projects</Link>,{" "}
            <a href={profile.links.cvDownload} download>download his CV</a> or{" "}
            <a href={profile.links.email}>contact him directly</a>.
          </p>
        </div>
      )}
      {finished && (
        <div className={styles.actions}>
          {content && status !== "failed" && <CopyButton text={content} onNotice={onNotice} />}
          {status !== "complete" && (
            <button type="button" onClick={() => onRetry(id)} disabled={!canRetry}>
              <RotateCcw size={14} aria-hidden="true" /> Try again
            </button>
          )}
        </div>
      )}
    </li>
  );
});
