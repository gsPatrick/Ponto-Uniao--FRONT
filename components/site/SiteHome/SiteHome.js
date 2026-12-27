"use client";
import SiteApp from "@/components/site/SiteApp/SiteApp";
import SiteCare from "@/components/site/SiteCare/SiteCare";
import SiteCompany from "@/components/site/SiteCompany/SiteCompany";
import SiteDevices from "@/components/site/SiteDevices/SiteDevices";
import SiteEnd from "@/components/site/SiteEnd/SiteEnd";
import SiteFaq from "@/components/site/SiteFaq/SiteFaq";
import SiteFooter from "@/components/site/SiteFooter/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader/SiteHeader";
import SiteHero from "@/components/site/SiteHero/SiteHero";
import SiteInstall from "@/components/site/SiteInstall/SiteInstall";
import SiteLeave from "@/components/site/SiteLeave/SiteLeave";
import SiteRoles from "@/components/site/SiteRoles/SiteRoles";
import SiteShift from "@/components/site/SiteShift/SiteShift";
import SiteSteps from "@/components/site/SiteSteps/SiteSteps";
import SiteUses from "@/components/site/SiteUses/SiteUses";
import SiteWorker from "@/components/site/SiteWorker/SiteWorker";
import styles from "./SiteHome.module.css";

/** Página pública. data-theme aqui fixa o Encontro, seja qual for o modo salvo. */
export default function SiteHome() {
  return (
    <SiteLeave data-theme="encontro" className={styles.site}>
      <SiteHeader />
      <main>
        <SiteHero />
        <SiteApp />
        <SiteInstall />
        <SiteDevices />
        <SiteWorker />
        <SiteCompany />
        <SiteShift />
        <SiteUses />
        <SiteSteps />
        <SiteRoles />
        <SiteCare />
        <SiteFaq />
        <SiteEnd />
      </main>
      <SiteFooter />
    </SiteLeave>
  );
}
