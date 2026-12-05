export default function LabelChip({ label }: { label: string }) {
  const x =
    label === "confirmed"
      ? "✓ Confirmed"
      : label === "unclear"
        ? "? Unclear"
        : label === "missing"
          ? "○ Missing"
          : "! Needs review";
  const c =
    label === "confirmed"
      ? "bg-green-100 text-green-800"
      : label === "unclear"
        ? "bg-amber-100 text-amber-800"
        : "bg-red-100 text-red-800";
  return <span className={`rounded-full px-2 py-1 text-xs font-semibold ${c}`}>{x}</span>;
}
