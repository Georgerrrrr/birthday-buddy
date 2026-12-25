import { LegalPage } from "@/components/legal-page";
import { getLocale } from "@/lib/i18n/server";
import { privacy } from "@/lib/legal";

export default async function PrivacyPage() {
  return <LegalPage doc={privacy(await getLocale())} />;
}
