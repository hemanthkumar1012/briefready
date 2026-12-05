"use client";
import { useEffect, useMemo, useState } from "react";
import type { AnalysisResult, Point } from "@/lib/types";
import { samples } from "@/lib/samples";
import { mask } from "@/lib/mask";
import { buildBrief, buildChecklist, buildQuestions, readiness } from "@/lib/compose";
import { briefText, questionsText } from "@/lib/format";
import LabelChip from "@/components/LabelChip";
import Toast from "@/components/Toast";
import { rulesOnlyPoints, scan } from "@/lib/engine";
import { z } from "zod";
const StoredState = z.object({
  text: z.string(),
  result: z.custom<AnalysisResult | null>(),
  over: z.record(z.string()),
});
const copy = async (s: string) => {
  try {
    await navigator.clipboard.writeText(s);
  } catch {
    const t = document.createElement("textarea");
    t.value = s;
    document.body.append(t);
    t.select();
    document.execCommand("copy");
    t.remove();
  }
};
export default function Page() {
  const [text, setText] = useState(""),
    [result, setResult] = useState<AnalysisResult | null>(null),
    [loading, setLoading] = useState(false),
    [hide, setHide] = useState(false),
    [tab, setTab] = useState<"review" | "brief" | "questions">("review"),
    [over, setOver] = useState<Record<string, string>>({}),
    [toast, setToast] = useState(false);
  useEffect(() => {
    try {
      const s = localStorage.getItem("briefready:v2");
      if (s) {
        const parsed = StoredState.safeParse(JSON.parse(s));
        if (!parsed.success) return;
        const x = parsed.data;
        setText(x.text || "");
        setResult(x.result);
        setOver(x.over || {});
      }
    } catch {}
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("briefready:v2", JSON.stringify({ text, result, over }));
    } catch {}
  }, [text, result, over]);
  const points = result?.points || [];
  const brief = useMemo(() => buildBrief(points, over), [points, over]);
  const questions = useMemo(() => buildQuestions(points), [points]);
  const run = async () => {
    setLoading(true);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25000);
      const r = await fetch("/api/analyse", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: hide ? mask(text) : text }),
        signal: controller.signal,
      });
      clearTimeout(timer);
      const d = await r.json();
      if (!r.ok && r.status < 500 && r.status !== 429) throw Error(d.message);
      if (!r.ok) throw Error("offline");
      setResult(d);
      setTab("review");
    } catch (e) {
      const request = hide ? mask(text) : text;
      if (
        request.trim().split(/\s+/).length >= 3 &&
        request.trim().length >= 15 &&
        request.length <= 5000
      ) {
        setResult({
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
        });
      } else alert(e instanceof Error ? e.message : "Could not analyse");
    } finally {
      setLoading(false);
    }
  };
  const doCopy = (s: string) => {
    copy(s);
    setToast(true);
    setTimeout(() => setToast(false), 1500);
  };
  const edit = (p: Point) => {
    const v = prompt("Edit summary", p.summary);
    if (v !== null)
      setResult(
        (r) =>
          r && {
            ...r,
            points: r.points.map((x) => (x.id === p.id ? { ...x, summary: v, source: "user" } : x)),
          },
      );
  };
  return (
    <main className="mx-auto max-w-7xl p-4 sm:p-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">BriefReady</h1>
          <p>From a vague client message to a brief you can trust</p>
        </div>
        <span className="rounded-full bg-blue-100 px-3 py-1 font-semibold text-blue-900">
          No quote, no fact
        </span>
      </header>
      <section className="card p-5">
        <textarea
          aria-label="Client request"
          className="focus min-h-36 w-full rounded border p-3"
          placeholder="Paste the client's message here…"
          maxLength={5000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === "Enter") run();
          }}
        />
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span>{text.length} / 5,000</span>
          {samples.map((s, i) => (
            <button key={s} className="focus rounded border px-2 py-1" onClick={() => setText(s)}>
              Sample {i + 1}
            </button>
          ))}
          <label className="ml-auto">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />{" "}
            Hide emails and phone numbers before analysis
          </label>
          <button
            disabled={loading}
            onClick={run}
            className="focus rounded bg-[#2B59C3] px-4 py-2 font-semibold text-white disabled:opacity-50"
          >
            {loading
              ? "Reading the request → Checking every quote → Building the brief"
              : "Analyse request"}
          </button>
        </div>
      </section>
      {!result ? (
        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="card p-5">
            <b>1. Paste</b>
            <p>Share a client message.</p>
          </div>
          <div className="card p-5">
            <b>2. Review</b>
            <p>Check every quoted fact.</p>
          </div>
          <div className="card p-5">
            <b>3. Copy</b>
            <p>Send a trustworthy brief.</p>
          </div>
        </section>
      ) : (
        <section className="mt-6 grid gap-6 lg:grid-cols-2">
          <aside className="card p-5">
            <h2 className="text-xl font-bold">Original request</h2>
            <p className="mt-4 whitespace-pre-wrap leading-7">{result.request}</p>
            <div className="mt-4 text-sm">
              {result.notices.map((n) => (
                <p key={n}>ℹ {n}</p>
              ))}
            </div>
          </aside>
          <section className="card p-5">
            <div role="tablist" className="mb-5 flex gap-2 border-b">
              {(["review", "brief", "questions"] as const).map((t) => (
                <button
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={`focus px-3 py-2 capitalize ${tab === t ? "border-b-2 border-blue-700 font-bold" : ""}`}
                >
                  {t} (
                  {t === "review" ? points.length : t === "brief" ? brief.length : questions.length}
                  )
                </button>
              ))}
            </div>
            {tab === "review" && (
              <div className="space-y-3">
                {(["confirmed", "unclear", "missing"] as const).map((l) => (
                  <div key={l}>
                    <h3 className="mb-2 font-bold">
                      <LabelChip label={l} /> ({points.filter((p) => p.label === l).length})
                    </h3>
                    {points
                      .filter((p) => p.label === l)
                      .map((p) => (
                        <article key={p.id} className="mb-2 rounded border p-3">
                          <div className="flex justify-between gap-2">
                            <b onClick={() => edit(p)} className="cursor-pointer">
                              {p.summary}
                            </b>
                            <button
                              aria-label="Delete point"
                              onClick={() =>
                                setResult(
                                  (r) =>
                                    r && { ...r, points: r.points.filter((x) => x.id !== p.id) },
                                )
                              }
                            >
                              ×
                            </button>
                          </div>
                          {p.quote && (
                            <i className="block text-sm">
                              “{p.quote}” {p.verified && "✓ quote verified"}
                            </i>
                          )}
                          {p.reason && <p className="text-sm">{p.reason}</p>}
                          {p.question && <p className="text-sm text-slate-600">{p.question}</p>}
                        </article>
                      ))}
                  </div>
                ))}
                <button
                  className="rounded border px-3 py-2"
                  onClick={() =>
                    setResult(
                      (r) =>
                        r && {
                          ...r,
                          points: [
                            ...r.points,
                            {
                              id: crypto.randomUUID(),
                              category: "other",
                              label: "missing",
                              summary: "New point",
                              quote: null,
                              reason: "Added by you",
                              question: null,
                              decisionId: null,
                              span: null,
                              verified: true,
                              source: "user",
                            },
                          ],
                        },
                    )
                  }
                >
                  + Add point
                </button>
              </div>
            )}
            {tab === "brief" && (
              <div>
                <p className="mb-3 font-semibold">
                  {readiness(points).count} of 10 key decisions confirmed
                </p>
                <div className="mb-5 h-2 rounded bg-slate-200">
                  <div
                    className="h-2 rounded bg-blue-700"
                    style={{ width: `${readiness(points).count * 10}%` }}
                  />
                </div>
                {brief.map((f) => (
                  <div className="mb-3" key={f.key}>
                    <b>{f.label}</b>
                    <textarea
                      className="mt-1 w-full rounded border p-2"
                      value={f.value || "To be confirmed"}
                      onChange={(e) => setOver({ ...over, [f.key]: e.target.value })}
                    />
                  </div>
                ))}
                <h3 className="font-bold">Deliverables checklist</h3>
                {buildChecklist(points).map((x) => (
                  <label className="block" key={x.id}>
                    <input type="checkbox" /> {x.text}
                    {x.unclear && " (To be confirmed)"}
                  </label>
                ))}
                <button
                  className="mt-4 rounded bg-[#2B59C3] px-3 py-2 text-white"
                  onClick={() => doCopy(briefText(brief))}
                >
                  Copy brief
                </button>
              </div>
            )}
            {tab === "questions" && (
              <div>
                <ol className="list-decimal pl-5">
                  {questions.map((q) => (
                    <li className="mb-3" key={q.id}>
                      <LabelChip label={q.priority === "high" ? "unclear" : "confirmed"} /> {q.text}
                    </li>
                  ))}
                </ol>
                <button
                  className="rounded bg-[#2B59C3] px-3 py-2 text-white"
                  onClick={() => doCopy(questionsText(questions))}
                >
                  Copy questions
                </button>
              </div>
            )}
          </section>
        </section>
      )}
      <footer className="mt-10 text-center text-sm text-slate-600">
        Draft only — please review before sending. Request text is processed by Google Gemini and is
        not stored on our server.
      </footer>
      <Toast show={toast} />
    </main>
  );
}
