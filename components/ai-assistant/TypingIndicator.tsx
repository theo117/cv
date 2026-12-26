import styles from "./ChatPanel.module.css";

export default function TypingIndicator() {
  return (
    <span className={styles.typing}>
      <span aria-hidden="true"><i /><i /><i /></span>
      Preparing a reply
    </span>
  );
}
