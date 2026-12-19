import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth-forms";
import { getCurrentUser } from "@/lib/dal";

export const metadata = { title: "Sign up · Birthday Buddy" };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return (
    <div className="mx-auto max-w-md px-5 py-16">
      <h1 className="font-display text-center text-4xl font-semibold">Create your account</h1>
      <p className="mt-2 text-center text-muted">Two minutes now, and you&apos;ll never forget a birthday again.</p>
      <div className="card mt-8"><SignupForm /></div>
    </div>
  );
}
