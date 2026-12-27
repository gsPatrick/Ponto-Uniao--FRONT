import SiteLegal from "@/components/site/SiteLegal/SiteLegal";
import { legalMetadata } from "@/lib/config/servidor";

export const generateMetadata = () => legalMetadata("Trabalho por conta própria", "contaPropria");

export default function Page() {
  return <SiteLegal path="/conta-propria" />;
}
