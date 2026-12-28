"use client";

import { ArrowUpRight, BotMessageSquare } from "lucide-react";
import { openAssistant } from "@/lib/ai/open-assistant";
import { suggestedQuestions } from "@/lib/ai/suggested-questions";

/** Opens the assistant from the hero. */
export function AskTheoButton() {
  return (
    <button type="button" className="button button-glass" data-assistant-entry aria-haspopup="dialog" onClick={() => openAssistant()}>
      <BotMessageSquare size={18} strokeWidth={1.6} aria-hidden="true" /> Ask Theo AI
    </button>
  );
}

/** Introduces the assistant in the page; each question opens it and is asked at once. */
export function AskTheoPrompts() {
  return (
    <aside className="ask-theo" aria-labelledby="ask-theo-heading" data-reveal>
      <div>
        <h2 id="ask-theo-heading"><BotMessageSquare size={26} strokeWidth={1.4} aria-hidden="true" /> Ask Theo AI</h2>
        <p>Short on time? Ask my AI assistant about my experience, skills or projects.</p>
      </div>
      <ul>
        {suggestedQuestions.slice(1, 5).map(question => (
          <li key={question}>
            <button type="button" aria-haspopup="dialog" onClick={() => openAssistant(question)}>
              {question} <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
