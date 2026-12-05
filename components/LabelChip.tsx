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
      ? "ui-badge ui-badge--green"
      : label === "unclear"
        ? "ui-badge ui-badge--amber"
        : label === "missing"
          ? "ui-badge ui-badge--red"
          : "ui-badge ui-badge--grey";
  return <span className={c}>{x}</span>;
}
