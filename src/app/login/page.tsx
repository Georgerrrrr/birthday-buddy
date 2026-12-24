import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { PasskeyLogin } from "@/components/passkey";
import { GoogleButton } from "@/components/google-button";
import { getCurrentUser } from "@/lib/dal";
import { googleEnabled } from "@/lib/google";
import { getDict } from "@/lib/i18n/server";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  if (await getCurrentUser()) redirect("/dashboard");
  const { t } = await getDict();
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <title>{`${t.auth.loginTitle} · Birthday Buddy`}</title>
      <h1 className="text-center text-2xl font-semibold">{t.auth.loginTitle}</h1>
      <p className="mt-2 text-center text-muted">{t.auth.loginLead}</p>
      {error === "google" && <p className="mt-6 rounded-xl bg-red-500/10 px-4 py-3 text-center text-sm text-red-500" role="alert">{t.auth.googleFailed}</p>}
      <div className="mt-8"><PasskeyLogin />{googleEnabled() && <GoogleButton />}<LoginForm /></div>
    </div>
  );
}
