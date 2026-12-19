export const metadata = { title: "Offline · Birthday Buddy" };

export default function Offline() {
  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <p className="text-5xl">📡</p>
      <h1 className="font-display mt-4 text-3xl font-semibold">You&apos;re offline</h1>
      <p className="mt-2 text-muted">Check your connection and try again. Your reminders keep working in the background.</p>
    </div>
  );
}
