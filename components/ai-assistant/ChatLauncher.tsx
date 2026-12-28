import { BotMessageSquare } from "lucide-react";
import { usePathname } from "next/navigation";
import { type Ref, useEffect, useState } from "react";
import styles from "./ChatLauncher.module.css";

export type LauncherStatus = "idle" | "loading" | "error" | "ready";

const labels: Record<LauncherStatus, string> = {
  idle: "Ask Theo AI",
  loading: "Opening…",
  error: "Couldn’t open. Reload page",
  ready: "Reply ready",
};

/** The footer link that rests in the launcher's corner at the end of a page. */
const KEEP_CLEAR = "footer a:last-child";
/** The hero has its own button for the assistant, so the launcher waits until it has gone. */
const HERO_BUTTON = "[data-assistant-entry]";

/** True while a match is in the window, or in the part of it left by `rootMargin`. */
function useInWindow(selector: string, rootMargin = "0px") {
  const pathname = usePathname();
  const [inWindow, setInWindow] = useState(false);
  useEffect(() => {
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setInWindow(visible.size > 0);
    }, { rootMargin });
    document.querySelectorAll(selector).forEach(element => observer.observe(element));
    return () => {
      observer.disconnect();
      setInWindow(false);
    };
  }, [pathname, selector, rootMargin]);
  return inWindow;
}

type Props = {
  ref: Ref<HTMLButtonElement>;
  open: boolean;
  status: LauncherStatus;
  onOpen: () => void;
  onPreload: () => void;
};

export default function ChatLauncher({ ref, open, status, onOpen, onPreload }: Props) {
  const raised = useInWindow(KEEP_CLEAR, "-88% 0px 0px 0px");
  const heroButton = useInWindow(HERO_BUTTON);
  const label = labels[status];
  return (
    <button
      ref={ref}
      type="button"
      className={styles.launcher}
      data-open={open}
      data-raised={raised}
      data-waiting={heroButton && status === "idle"}
      data-status={status}
      aria-label={status === "idle" ? undefined : `Ask Theo AI: ${label}`}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-busy={status === "loading"}
      onClick={onOpen}
      onPointerEnter={onPreload}
      onFocus={onPreload}
    >
      <BotMessageSquare size={20} strokeWidth={1.5} aria-hidden="true" />
      <span className={styles.launcherLabel}>{label}</span>
    </button>
  );
}
