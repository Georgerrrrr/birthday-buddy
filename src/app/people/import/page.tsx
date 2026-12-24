import { ImportPeople } from "@/components/import-people";
import { listLovedOnes, requireUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";

export default async function ImportPage() {
  const user = await requireUser();
  const { t } = await getDict();
  const have = (await listLovedOnes(user.id)).map((p) => `${p.name.toLowerCase()}|${p.birthMonth}|${p.birthDay}`);
  return (
    <div className="mx-auto max-w-xl px-4 pt-6 pb-10">
      <title>{`${t.importer.title} · Birthday Buddy`}</title>
      <h1 className="text-3xl font-extrabold tracking-tight">{t.importer.title}</h1>
      <p className="mt-2 opacity-80">{t.importer.lead}</p>
      <ImportPeople have={have} />
    </div>
  );
}
