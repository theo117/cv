import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import styles from "./ChatPanel.module.css";

type Props = {
  questions: readonly string[];
  /** How many to show before the visitor asks for the rest. */
  initial: number;
  onSelect: (question: string) => void;
};

export default function SuggestedQuestions({ questions, initial, onSelect }: Props) {
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const visible = expanded ? questions : questions.slice(0, initial);
  return (
    <div className={styles.suggestions}>
      <ul id={listId} aria-label="Suggested questions">
        {visible.map(question => (
          <li key={question}>
            <button type="button" onClick={() => onSelect(question)}>
              {question} <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {questions.length > initial && (
        <button type="button" className={styles.more} aria-expanded={expanded} aria-controls={listId} onClick={() => setExpanded(value => !value)}>
          {expanded ? "Fewer questions" : initial ? "More questions" : "Suggested questions"}
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
