import SiteAppPage from "@/components/site/SiteAppPage/SiteAppPage";
import { appMetadata } from "@/lib/apps";

export const metadata = { title: "Baixar o aplicativo para empresas | Ponto União", description: "Publique missões, veja quem chegou e confirme as horas pelo celular.", ...appMetadata("empresa", true) };

export default function Page() {
  return <SiteAppPage side="empresa" />;
}
