import SiteAppPage from "@/components/site/SiteAppPage/SiteAppPage";
import { appMetadata } from "@/lib/apps";

export const metadata = { title: "Baixar o aplicativo | Ponto União", description: "Veja missões, faça o check-in e acompanhe o seu Pix pelo celular.", ...appMetadata("autonomo", true) };

export default function Page() {
  return <SiteAppPage side="autonomo" />;
}
