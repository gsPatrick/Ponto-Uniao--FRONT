import SiteChoose from "@/components/site/SiteChoose/SiteChoose";
import SiteFooter from "@/components/site/SiteFooter/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader/SiteHeader";
import SiteLeave from "@/components/site/SiteLeave/SiteLeave";
import { SEARCH } from "@/lib/siteTexts";

export const metadata = { ...SEARCH.baixar, manifest: null }; // aqui ainda não há aplicativo escolhido para o navegador oferecer

export default function Page() {
  return (
    <SiteLeave data-theme="encontro">
      <SiteHeader />
      <main><SiteChoose /></main>
      <SiteFooter />
    </SiteLeave>
  );
}
