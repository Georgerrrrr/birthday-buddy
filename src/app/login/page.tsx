import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  const { t } = await getDict();
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <title>{`${t.auth.loginTitle} · Birthday Buddy`}</title>
      <h1 className="text-center text-2xl font-semibold">{t.auth.loginTitle}</h1>
      <p className="mt-2 text-center text-muted">{t.auth.loginLead}</p>
      <div className="mt-8"><LoginForm /></div>
    </div>
  );
}
