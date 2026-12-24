export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10" aria-busy>
      <div className="h-10 w-48 animate-pulse rounded-xl bg-line" />
      <div className="mt-8 space-y-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-3xl bg-surface" />)}
      </div>
    </div>
  );
}
