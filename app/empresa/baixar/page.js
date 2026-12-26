import SiteAppPage from "@/components/site/SiteAppPage/SiteAppPage";
import { appMetadata } from "@/lib/apps";
import { SEARCH } from "@/lib/siteTexts";

export const metadata = { ...SEARCH.empresa, ...appMetadata("empresa", true) };

export default function Page() {
  return <SiteAppPage side="empresa" />;
}
