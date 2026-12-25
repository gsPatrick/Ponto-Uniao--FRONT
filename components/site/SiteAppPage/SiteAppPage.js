import SiteApp from "@/components/site/SiteApp/SiteApp";
import SiteFooter from "@/components/site/SiteFooter/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader/SiteHeader";
import SiteLeave from "@/components/site/SiteLeave/SiteLeave";

/** Endereço curto de cada aplicativo: é para onde o QR Code e os links levam. */
export default function SiteAppPage({ side }) {
  return (
    <SiteLeave data-theme="encontro">
      <SiteHeader />
      <main><SiteApp side={side} page /></main>
      <SiteFooter />
    </SiteLeave>
  );
}
