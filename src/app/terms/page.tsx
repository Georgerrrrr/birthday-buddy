import { LegalPage } from "@/components/legal-page";
import { getLocale } from "@/lib/i18n/server";
import { terms } from "@/lib/legal";

export default async function TermsPage() {
  return <LegalPage doc={terms(await getLocale())} />;
}
