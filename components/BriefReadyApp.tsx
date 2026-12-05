"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AnalysisResult, Point, Question } from "@/lib/types";
import { samples } from "@/lib/samples";
import { mask } from "@/lib/mask";
import { buildBrief, buildChecklist, buildQuestions, readiness } from "@/lib/compose";
import { briefText, questionsText } from "@/lib/format";
import { rulesOnlyPoints, scan } from "@/lib/engine";
import OriginalPanel from "@/components/OriginalPanel";
import BriefPanel from "@/components/BriefPanel";
import PointCard from "@/components/PointCard";
import QuestionsPanel from "@/components/QuestionsPanel";
import LabelChip from "@/components/LabelChip";
import {
  Alert,
  Badge,
  Button,
  Card,
  ProgressRing,
  Skeleton,
  Tabs,
  Toast,
  Tooltip,
} from "@/components/ui";
import { useClipboard } from "@/hooks/useClipboard";
import { useKeyboardShortcut } from "@/hooks/useKeyboardShortcut";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { z } from "zod";

const StoredState = z.object({
  text: z.string(),
  result: z.custom<AnalysisResult | null>(),
  over: z.record(z.string()),
});
type StoredState = z.infer<typeof StoredState>;
const initialState: StoredState = { text: "", result: null, over: {} };
const parseStoredState = (value: unknown) => {
  const parsed = StoredState.safeParse(value);
  return parsed.success ? parsed.data : null;
};
const examples = [
  { label: "Bakery website", index: 1 },
  { label: "Gym booking app", index: 2 },
  { label: "College fest site", index: 3 },
  { label: "Very vague request", index: 0 },
];
const labels = ["confirmed", "unclear", "missing"] as const;
type ToastState = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export default function BriefReadyApp() {
  const [stored, setStored, clearStored, storageError] = useLocalStorage(
    "briefready:v2",
    initialState,
    parseStoredState,
  );
  const { text, result, over } = stored;
  const [loading, setLoading] = useState(false);
  const [hide, setHide] = useState(false);
  const [tab, setTab] = useState("review");
  const [toast, setToast] = useState<ToastState | null>(null);
  const [error, setError] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [activePoint, setActivePoint] = useState("");
  const [questionsEdit, setQuestionsEdit] = useState<Question[] | null>(null);
  const [focusRequest, setFocusRequest] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const clipboard = useClipboard();
  const points = result?.points || [];
  const brief = useMemo(() => buildBrief(points, over), [points, over]);
  const generatedQuestions = useMemo(() => buildQuestions(points), [points]);
  const questions = questionsEdit ?? generatedQuestions;
  const score = readiness(points);
  const counts = useMemo(
    () => ({
      confirmed: points.filter((point) => point.label === "confirmed").length,
      unclear: points.filter((point) => point.label === "unclear").length,
      missing: points.filter((point) => point.label === "missing").length,
    }),
    [points],
  );
  const offline = !!result?.notices.some((notice) => /offline/i.test(notice));
  const mode = !result
    ? "Ready"
    : offline
      ? "Offline"
      : result.mode === "ai"
        ? "AI mode"
        : "Rules-only";
  const readyToQuote = counts.unclear === 0 && counts.missing === 0;

  useEffect(() => {
    if (!loading) {
      setElapsed(0);
      return;
    }
    const started = Date.now();
    const interval = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - started) / 1000));
    }, 250);
    return () => window.clearInterval(interval);
  }, [loading]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input || result) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 420)}px`;
  }, [result, text]);

  useEffect(() => {
    if (!result && focusRequest) {
      inputRef.current?.focus();
      setFocusRequest(false);
    }
  }, [focusRequest, result]);

  const showToast = useCallback((message: string, action?: ToastState) => {
    setToast(action ? { ...action, message } : { message });
  }, []);

  const run = useCallback(async () => {
    if (loading) return;
    setError("");
    setLoading(true);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);
      try {
        const response = await fetch("/api/analyse", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text: hide ? mask(text) : text }),
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok && response.status < 500 && response.status !== 429)
          throw Error(data.message);
        if (!response.ok) throw Error("offline");
        setStored((previous) => ({ ...previous, result: data }));
        setQuestionsEdit(null);
        setTab("review");
      } finally {
        clearTimeout(timer);
      }
    } catch (caught) {
      const request = hide ? mask(text) : text;
      if (
        request.trim().split(/\s+/).length >= 3 &&
        request.trim().length >= 15 &&
        request.length <= 5000
      ) {
        setStored((previous) => ({
          ...previous,
          result: {
            request,
            mode: "rules-only",
            isProjectRequest: /\b(need|build|website|app|design)\b/i.test(request),
            projectType: /app/i.test(request)
              ? "mobile app"
              : /website|web/i.test(request)
                ? "website"
                : "unknown",
            notices: ["Analysed in your browser (offline mode) — AI was not reachable."],
            points: rulesOnlyPoints(request, scan(request)),
            needsReview: [],
            createdAt: new Date().toISOString(),
          },
        }));
        setQuestionsEdit(null);
        setTab("review");
      } else {
        setError(caught instanceof Error ? caught.message : "Could not analyse this request.");
      }
    } finally {
      setLoading(false);
    }
  }, [hide, loading, setStored, text]);

  useKeyboardShortcut("Enter", run, !loading && text.trim().length > 0);

  const copy = async (value: string) => {
    const copied = await clipboard(value);
    showToast(copied ? "Copied to clipboard" : "Could not copy. Please select and copy the text.");
  };

  const setText = (value: string) => setStored((previous) => ({ ...previous, text: value }));
  const updatePoint = (updated: Point) =>
    setStored((previous) => ({
      ...previous,
      result: previous.result
        ? {
            ...previous.result,
            points: previous.result.points.map((point) =>
              point.id === updated.id ? updated : point,
            ),
          }
        : null,
    }));

  const deletePoint = (point: Point) => {
    const index = points.findIndex((item) => item.id === point.id);
    setStored((previous) => ({
      ...previous,
      result: previous.result
        ? {
            ...previous.result,
            points: previous.result.points.filter((item) => item.id !== point.id),
          }
        : null,
    }));
    showToast("Point deleted", {
      message: "Point deleted",
      actionLabel: "Undo",
      onAction: () => {
        setStored((previous) => {
          if (!previous.result || previous.result.points.some((item) => item.id === point.id))
            return previous;
          const restored = [...previous.result.points];
          restored.splice(Math.min(index, restored.length), 0, point);
          return { ...previous, result: { ...previous.result, points: restored } };
        });
        setToast(null);
      },
    });
  };

  const addPoint = (summary: string) => {
    const point: Point = {
      id: crypto.randomUUID(),
      category: "other",
      label: "missing",
      summary,
      quote: null,
      reason: "Added by you",
      question: null,
      decisionId: null,
      span: null,
      verified: true,
      source: "user",
    };
    setStored((previous) => ({
      ...previous,
      result: previous.result
        ? { ...previous.result, points: [...previous.result.points, point] }
        : null,
    }));
  };

  const startNewBrief = () => {
    clearStored();
    setHide(false);
    setTab("review");
    setError("");
    setQuestionsEdit(null);
    setToast(null);
    setFocusRequest(true);
  };

  const jumpToPoint = (id: string) => {
    setTab("review");
    setActivePoint(id);
    window.setTimeout(() => {
      const target = document.getElementById(`point-${id}`);
      const group = target?.closest("details");
      if (group) group.open = true;
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      window.setTimeout(() => setActivePoint(""), 1400);
    }, 80);
  };

  const chooseExample = (index: number) => {
    setText(samples[index]);
    inputRef.current?.focus();
  };

  const changeQuestions = (updated: Question[]) => setQuestionsEdit(updated);
  const printFields = buildBrief(points, over);
  const printChecklist = buildChecklist(points);
  const printQuestions = questionsText(questions);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            BR
          </div>
          <div className="brand-name">
            BriefReady
            <span className="no-quote-pill">No quote, no fact</span>
          </div>
        </div>
        <div className="topbar-actions">
          <Tooltip label="AI mode uses Gemini. Rules-only uses local checks. Offline means the request was analysed in your browser.">
            <Badge
              ariaLabel={`Analysis mode: ${mode}`}
              tone={offline ? "amber" : result?.mode === "ai" ? "green" : "grey"}
            >
              <span aria-hidden="true">{offline ? "○" : result?.mode === "ai" ? "✓" : "i"}</span>
              <span className="mode-badge">{mode}</span>
            </Badge>
          </Tooltip>
          <Button
            variant="secondary"
            size="small"
            className="new-brief-button"
            aria-label="Start a new brief"
            onClick={startNewBrief}
          >
            <span aria-hidden="true">＋</span> <span className="new-brief-label">New brief</span>
          </Button>
        </div>
      </header>

      <main className="page-wrap">
        {storageError && <Alert tone="warning">{storageError}</Alert>}
        {!result ? (
          <>
            <section className="hero" aria-labelledby="page-title">
              <p className="eyebrow">Clear requests. Confident quotes.</p>
              <h1 id="page-title">From a vague client message to a brief you can trust</h1>
              <p className="hero-subtitle">
                Turn client messages into a clear, evidence-led project brief.
              </p>
            </section>

            <Card className="input-card">
              <label className="sr-only" htmlFor="client-request">
                Client request
              </label>
              <textarea
                ref={inputRef}
                id="client-request"
                className="request-input"
                placeholder="Paste the client's message here…"
                maxLength={5000}
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  event.target.style.height = "auto";
                  event.target.style.height = `${Math.min(event.target.scrollHeight, 420)}px`;
                }}
              />
              <div className="input-actions">
                <span className="character-count" aria-live="polite">
                  {text.length} / 5,000
                </span>
                <Tooltip label="Hide email addresses and phone numbers before sending the request for analysis.">
                  <label className="privacy-toggle">
                    <input
                      type="checkbox"
                      checked={hide}
                      onChange={(event) => setHide(event.target.checked)}
                    />
                    Hide emails and phone numbers
                  </label>
                </Tooltip>
                <Button
                  variant="primary"
                  size="large"
                  loading={loading}
                  disabled={!text.trim()}
                  onClick={run}
                >
                  Analyse request <span className="shortcut-hint">Ctrl + Enter</span>
                </Button>
              </div>
              {error && <Alert tone="error">{error}</Alert>}
            </Card>

            <div className="sample-row">
              <p>Start with an example</p>
              <div className="sample-chips">
                {examples.map((example) => (
                  <button
                    className="ui-chip"
                    key={example.label}
                    type="button"
                    onClick={() => chooseExample(example.index)}
                  >
                    {example.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <section className="loading-layout" aria-live="polite" aria-busy="true">
                <Card className="section-card">
                  <p className="loading-copy">Preparing a trustworthy brief</p>
                  <ol className="loading-steps">
                    {["Reading the request", "Checking every quote", "Building the brief"].map(
                      (step, index) => {
                        const current = Math.min(2, Math.floor(elapsed / 2));
                        return (
                          <li
                            key={step}
                            className="loading-step"
                            aria-current={current === index ? "step" : undefined}
                          >
                            <span className="loading-step-dot" aria-hidden="true">
                              {index < current ? "✓" : index + 1}
                            </span>
                            {step}
                          </li>
                        );
                      },
                    )}
                  </ol>
                  <p className="elapsed-time">Time elapsed: {elapsed} seconds</p>
                </Card>
                <div className="skeleton-stack" aria-hidden="true">
                  {[0, 1, 2].map((item) => (
                    <div className="skeleton-card" key={item}>
                      <Skeleton className="skeleton-line skeleton-line--short" />
                      <Skeleton className="skeleton-line skeleton-line--long" />
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <nav className="step-strip" aria-label="How BriefReady works">
                <span className="step-item">
                  <span className="step-number">1</span> Paste
                </span>
                <span className="step-arrow" aria-hidden="true">
                  →
                </span>
                <span className="step-item">
                  <span className="step-number">2</span> Review
                </span>
                <span className="step-arrow" aria-hidden="true">
                  →
                </span>
                <span className="step-item">
                  <span className="step-number">3</span> Send
                </span>
              </nav>
            )}
          </>
        ) : (
          <>
            <h1 className="sr-only">Your project review</h1>
            <section className="summary-strip ui-card" aria-label="Brief readiness summary">
              <div className="summary-main">
                <ProgressRing value={score.count} total={score.total} />
                <div>
                  <div className="readiness-label">
                    {score.count} of {score.total} decisions confirmed
                  </div>
                  <div className="summary-status">
                    <Badge tone={readyToQuote ? "green" : "amber"}>
                      {readyToQuote ? "✓ Ready to quote" : "? Needs answers"}
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="summary-counts" aria-label="Point counts">
                <span>
                  <LabelChip label="confirmed" /> {counts.confirmed}
                </span>
                <span>
                  <LabelChip label="unclear" /> {counts.unclear}
                </span>
                <span>
                  <LabelChip label="missing" /> {counts.missing}
                </span>
              </div>
              <div className="summary-actions">
                <Button variant="secondary" onClick={() => copy(questionsText(questions))}>
                  Copy questions
                </Button>
                <Button variant="primary" onClick={() => copy(briefText(brief))}>
                  Copy brief
                </Button>
              </div>
            </section>

            <section className="workspace">
              <aside className="original-sticky">
                <OriginalPanel
                  request={result.request}
                  points={points}
                  notices={result.notices}
                  onPoint={jumpToPoint}
                />
              </aside>
              <section className="right-workspace" aria-label="Review and prepare your brief">
                <Tabs
                  active={tab}
                  onChange={setTab}
                  tabs={[
                    { id: "review", label: "Review", count: points.length },
                    { id: "brief", label: "Brief", count: brief.length },
                    { id: "questions", label: "Questions", count: questions.length },
                  ]}
                />

                {tab === "review" && (
                  <div
                    className="tab-panel"
                    id="panel-review"
                    role="tabpanel"
                    aria-labelledby="tab-review"
                  >
                    {labels.map((label) => {
                      const grouped = points.filter((point) => point.label === label);
                      return (
                        <details className="ui-card group-details" key={label} open>
                          <summary>
                            <span className="field-heading">
                              <LabelChip label={label} />
                              <span className="section-subtitle">{grouped.length} points</span>
                            </span>
                          </summary>
                          <div className="group-content">
                            {grouped.map((point) => (
                              <PointCard
                                key={point.id}
                                point={point}
                                flash={activePoint === point.id}
                                onChange={updatePoint}
                                onDelete={() => deletePoint(point)}
                                onEvidence={() =>
                                  document
                                    .getElementById("original-request")
                                    ?.scrollIntoView({ behavior: "smooth" })
                                }
                              />
                            ))}
                          </div>
                        </details>
                      );
                    })}
                    <AddPointForm onAdd={addPoint} />
                    {result.needsReview.length > 0 && (
                      <details className="ui-card group-details">
                        <summary>
                          <LabelChip label="needs review" /> {result.needsReview.length} unverified
                          suggestions
                        </summary>
                        <p className="section-subtitle group-content">
                          These suggestions are not included in the brief because their quotes could
                          not be verified.
                        </p>
                      </details>
                    )}
                  </div>
                )}

                {tab === "brief" && (
                  <BriefPanel
                    points={points}
                    overrides={over}
                    createdAt={result.createdAt}
                    onOverride={(key, value) =>
                      setStored((previous) => ({
                        ...previous,
                        over: { ...previous.over, [key]: value },
                      }))
                    }
                    onReset={(key) =>
                      setStored((previous) => {
                        const next = { ...previous.over };
                        delete next[key];
                        return { ...previous, over: next };
                      })
                    }
                    onCopy={copy}
                  />
                )}

                {tab === "questions" && (
                  <QuestionsPanel questions={questions} onChange={changeQuestions} onCopy={copy} />
                )}
              </section>
            </section>

            <section className="print-only print-document" aria-label="Print brief">
              <h1>Draft brief</h1>
              <p>
                Prepared{" "}
                {new Date(result.createdAt).toLocaleDateString("en-GB", { timeZone: "UTC" })}
              </p>
              <h2>Project details</h2>
              {printFields.map((field) => (
                <div className="print-field" key={field.key}>
                  <strong>{field.label}</strong>
                  <span>{field.value || "To be confirmed"}</span>
                </div>
              ))}
              <h2>Deliverables checklist</h2>
              <ul>
                {printChecklist.map((item) => (
                  <li key={item.id}>
                    {item.text}
                    {item.unclear ? " — To be confirmed" : ""}
                  </li>
                ))}
                {printChecklist.length === 0 && <li>To be confirmed</li>}
              </ul>
              <h2>Questions for the client</h2>
              <p className="print-question-message">{printQuestions}</p>
            </section>
          </>
        )}
      </main>

      <footer className="site-footer">
        <p>
          Draft only — please review before sending. Request text is processed by Google Gemini and
          is not stored on our server.
        </p>
        <p>Built by Team EDITH</p>
      </footer>
      {toast && (
        <div className="toast-host">
          <Toast
            message={toast.message}
            actionLabel={toast.actionLabel}
            onAction={toast.onAction}
            onDismiss={() => setToast(null)}
          />
        </div>
      )}
    </div>
  );
}

function AddPointForm({ onAdd }: { onAdd: (summary: string) => void }) {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState("");
  if (!open)
    return (
      <Button variant="secondary" className="mt-2" onClick={() => setOpen(true)}>
        ＋ Add point
      </Button>
    );
  return (
    <form
      className="add-point-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!summary.trim()) return;
        onAdd(summary.trim());
        setSummary("");
        setOpen(false);
      }}
    >
      <label htmlFor="new-point" className="section-title">
        Add a review point
      </label>
      <input
        id="new-point"
        className="field-control"
        autoFocus
        value={summary}
        onChange={(event) => setSummary(event.target.value)}
        placeholder="Write the point to clarify"
      />
      <div className="brief-actions">
        <Button type="submit" variant="primary" disabled={!summary.trim()}>
          Add point
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
