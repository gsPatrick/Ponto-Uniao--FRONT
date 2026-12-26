import SiteLegal from "@/components/site/SiteLegal/SiteLegal";
import { legalMetadata } from "@/lib/config/servidor";

export const generateMetadata = () => legalMetadata("Política de privacidade");

export default function Page() {
  return <SiteLegal path="/privacidade" />;
}
