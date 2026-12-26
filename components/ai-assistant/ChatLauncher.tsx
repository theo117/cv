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

/** Existing links that rest in the launcher's corner at the top and end of a page. */
const KEEP_CLEAR = ".hero-bottom .round-link, footer a:last-child";

/** True while one of those links is in the bottom strip of the window. */
function useCornerOccupied() {
  const pathname = usePathname();
  const [occupied, setOccupied] = useState(false);
  useEffect(() => {
    const inStrip = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) inStrip.add(entry.target);
        else inStrip.delete(entry.target);
      }
      setOccupied(inStrip.size > 0);
    }, { rootMargin: "-88% 0px 0px 0px" });
    document.querySelectorAll(KEEP_CLEAR).forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [pathname]);
  return occupied;
}

type Props = {
  ref: Ref<HTMLButtonElement>;
  open: boolean;
  status: LauncherStatus;
  onOpen: () => void;
  onPreload: () => void;
};

export default function ChatLauncher({ ref, open, status, onOpen, onPreload }: Props) {
  const raised = useCornerOccupied();
  const label = labels[status];
  return (
    <button
      ref={ref}
      type="button"
      className={styles.launcher}
      data-open={open}
      data-raised={raised}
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
