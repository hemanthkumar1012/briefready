"use client";

import { useState } from "react";
import { questionsText } from "@/lib/format";
import type { Question } from "@/lib/types";

interface Props {
  questions: Question[];
  onChange: (questions: Question[]) => void;
  onCopy: (text: string) => void;
}

/** Lets users edit, remove and copy prioritised client questions. */
export default function QuestionsPanel({ questions, onChange, onCopy }: Props) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? questions : questions.slice(0, 5);
  const colours = {
    high: "bg-red-100 text-red-800",
    medium: "bg-amber-100 text-amber-800",
    low: "bg-slate-100 text-slate-800",
  };
  return (
    <div>
      <ol className="list-decimal pl-5">
        {visible.map((question) => (
          <li className="mb-3" key={question.id}>
            <span
              className={
                "mr-2 rounded px-2 py-1 text-xs font-semibold " + colours[question.priority]
              }
            >
              {question.priority[0].toUpperCase() + question.priority.slice(1)}
            </span>
            <input
              className="w-3/4 border-b"
              value={question.text}
              onChange={(event) =>
                onChange(
                  questions.map((item) =>
                    item.id === question.id ? { ...item, text: event.target.value } : item,
                  ),
                )
              }
            />
            <button
              className="ml-2"
              aria-label="Delete question"
              onClick={() => onChange(questions.filter((item) => item.id !== question.id))}
            >
              ×
            </button>
          </li>
        ))}
      </ol>
      {questions.length > 5 && (
        <button className="mb-4 underline" onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show fewer" : "Show all (" + questions.length + ")"}
        </button>
      )}
      <button
        className="rounded bg-[#2B59C3] px-3 py-2 text-white"
        onClick={() => onCopy(questionsText(questions))}
      >
        Copy questions
      </button>
    </div>
  );
}
