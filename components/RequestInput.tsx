import { samples } from "@/lib/samples";

interface RequestInputProps {
  text: string;
  hidden: boolean;
  loading: boolean;
  onTextChange: (value: string) => void;
  onHiddenChange: (value: boolean) => void;
  onAnalyse: () => void;
}

/** Collects a request and keeps analysis actions accessible by mouse and keyboard. */
export default function RequestInput(props: RequestInputProps) {
  return (
    <section className="card p-5">
      <textarea
        aria-label="Client request"
        className="focus min-h-36 w-full rounded border p-3"
        placeholder="Paste the client's message here…"
        maxLength={5000}
        value={props.text}
        onChange={(event) => props.onTextChange(event.target.value)}
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === "Enter") props.onAnalyse();
        }}
      />
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span>{props.text.length} / 5,000</span>
        {samples.map((sample, index) => (
          <button
            key={sample}
            className="focus rounded border px-2 py-1"
            onClick={() => props.onTextChange(sample)}
          >
            Sample {index + 1}
          </button>
        ))}
        <label className="ml-auto">
          <input
            type="checkbox"
            checked={props.hidden}
            onChange={(event) => props.onHiddenChange(event.target.checked)}
          />{" "}
          Hide emails and phone numbers before analysis
        </label>
        <button
          disabled={props.loading}
          onClick={props.onAnalyse}
          className="focus rounded bg-[#2B59C3] px-4 py-2 font-semibold text-white disabled:opacity-50"
        >
          {props.loading
            ? "Reading the request → Checking every quote → Building the brief"
            : "Analyse request"}
        </button>
      </div>
    </section>
  );
}
