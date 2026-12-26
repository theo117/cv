import { useEffect, useState } from "react";
import styles from "./ChatPanel.module.css";

const LONG_WAIT_MS = 8_000;

export default function TypingIndicator() {
  // The live model runs on a small server and may have a queue. Say so, or a
  // long wait looks like a fault.
  const [longWait, setLongWait] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLongWait(true), LONG_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <span className={styles.typing}>
      <span aria-hidden="true"><i /><i /><i /></span>
      {longWait ? "Still preparing. This can take a minute or two." : "Preparing a reply"}
    </span>
  );
}
