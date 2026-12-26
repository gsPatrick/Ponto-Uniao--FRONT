import SiteHome from "@/components/site/SiteHome/SiteHome";
import { SEARCH } from "@/lib/siteTexts";

export const metadata = SEARCH.inicio;

export default function Home() {
  return <SiteHome />;
}
