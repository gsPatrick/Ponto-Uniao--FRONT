import SiteAppPage from "@/components/site/SiteAppPage/SiteAppPage";
import { appMetadata } from "@/lib/apps";
import { SEARCH } from "@/lib/siteTexts";

export const metadata = { ...SEARCH.autonomo, ...appMetadata("autonomo", true) };

export default function Page() {
  return <SiteAppPage side="autonomo" />;
}
