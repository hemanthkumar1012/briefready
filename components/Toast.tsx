export default function Toast({ show }: { show: boolean }) {
  return show ? (
    <div className="fixed bottom-5 right-5 rounded bg-slate-900 px-4 py-2 text-white">Copied</div>
  ) : null;
}
