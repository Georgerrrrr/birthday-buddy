import { getDict } from "@/lib/i18n/server";

export default async function Offline() {
  const { t } = await getDict();
  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <p className="text-5xl">📡</p>
      <h1 className="mt-4 text-2xl font-semibold">{t.offline.title}</h1>
      <p className="mt-2 text-muted">{t.offline.text}</p>
    </div>
  );
}
