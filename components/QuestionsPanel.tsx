"use client";

import { useState } from "react";
import { questionsText } from "@/lib/format";
import type { Question } from "@/lib/types";
import { Button, Card } from "./ui";

interface Props {
  questions: Question[];
  onChange: (questions: Question[]) => void;
  onCopy: (text: string) => void;
}

/** Allows clients to refine, reorder and share the prepared questions. */
export default function QuestionsPanel({ questions, onChange, onCopy }: Props) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? questions : questions.slice(0, 5);
  const message = questionsText(questions);
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(message)}`;
  const mailto = `mailto:?subject=${encodeURIComponent("A few questions about your project")}&body=${encodeURIComponent(message)}`;

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    const updated = [...questions];
    [updated[index], updated[target]] = [updated[target], updated[index]];
    onChange(updated);
  };

  return (
    <div className="tab-panel" id="panel-questions" role="tabpanel" aria-labelledby="tab-questions">
      {questions.length === 0 ? (
        <Card className="section-card">
          <h2 className="section-title">No questions yet</h2>
          <p className="section-subtitle">
            Questions will appear here when a detail needs confirming.
          </p>
        </Card>
      ) : (
        <>
          <ol className="questions-list" aria-label="Questions for the client">
            {visible.map((question, index) => (
              <li className="question-row" key={question.id}>
                <span className="question-number" aria-label={`Question ${index + 1}`}>
                  {index + 1}
                </span>
                <div>
                  <label className="sr-only" htmlFor={`question-${question.id}`}>
                    Edit question {index + 1}
                  </label>
                  <textarea
                    id={`question-${question.id}`}
                    className="question-text"
                    rows={2}
                    value={question.text}
                    onChange={(event) =>
                      onChange(
                        questions.map((item) =>
                          item.id === question.id ? { ...item, text: event.target.value } : item,
                        ),
                      )
                    }
                  />
                  <span
                    className={`ui-badge ${question.priority === "high" ? "ui-badge--red" : question.priority === "medium" ? "ui-badge--amber" : "ui-badge--grey"}`}
                  >
                    {question.priority[0].toUpperCase() + question.priority.slice(1)} priority
                  </span>
                </div>
                <div className="question-tools">
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Move question ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Move question ${index + 1} down`}
                    disabled={index === questions.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Delete question ${index + 1}`}
                    onClick={() => onChange(questions.filter((item) => item.id !== question.id))}
                  >
                    ×
                  </button>
                </div>
              </li>
            ))}
          </ol>
          {questions.length > 5 && (
            <Button className="mt-3" variant="ghost" onClick={() => setShowAll((value) => !value)}>
              {showAll ? "Show fewer" : `Show all ${questions.length} questions`}
            </Button>
          )}

          <Card className="question-preview">
            <h3>Message preview</h3>
            <p>{message}</p>
          </Card>

          <div className="brief-actions">
            <Button variant="primary" onClick={() => onCopy(message)}>
              Copy questions
            </Button>
            <a
              className="ui-button ui-button--secondary"
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
            >
              Send on WhatsApp
            </a>
            <a className="ui-button ui-button--secondary" href={mailto}>
              Send by email
            </a>
          </div>
        </>
      )}
    </div>
  );
}
