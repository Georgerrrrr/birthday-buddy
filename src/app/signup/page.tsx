import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/dal";
import { getDict } from "@/lib/i18n/server";

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  const { t } = await getDict();
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <title>{`${t.auth.signupTitle} · Birthday Buddy`}</title>
      <h1 className="text-center text-2xl font-semibold">{t.auth.signupTitle}</h1>
      <p className="mt-2 text-center text-muted">{t.auth.signupLead}</p>
      <div className="mt-8"><SignupForm /></div>
    </div>
  );
}
