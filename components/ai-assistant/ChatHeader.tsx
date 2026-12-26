import { BotMessageSquare, Minus, SquarePen, X } from "lucide-react";
import styles from "./ChatPanel.module.css";

type Props = {
  demo: boolean;
  canClear: boolean;
  onClear: () => void;
  onMinimise: () => void;
  onClose: () => void;
};

// A div, not <header>/<footer>: globals.css styles bare landmark elements.
export default function ChatHeader({ demo, canClear, onClear, onMinimise, onClose }: Props) {
  return (
    <div className={styles.header}>
      <BotMessageSquare className={styles.headerIcon} size={20} strokeWidth={1.5} aria-hidden="true" />
      <h2 id="ask-theo-title" className={styles.title}>Ask Theo AI</h2>
      {demo && <span className={styles.badge}>Demo</span>}
      <div className={styles.controls}>
        <button type="button" onClick={onClear} disabled={!canClear} aria-label="Clear and start a new conversation" title="New conversation">
          <SquarePen size={17} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <button type="button" onClick={onMinimise} aria-label="Minimise assistant" title="Minimise">
          <Minus size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
        <button type="button" onClick={onClose} aria-label="Close assistant" title="Close">
          <X size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
