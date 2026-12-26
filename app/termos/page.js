import SiteLegal from "@/components/site/SiteLegal/SiteLegal";
import { legalMetadata } from "@/lib/config/servidor";

export const generateMetadata = () => legalMetadata("Termos de uso");

export default function Page() {
  return <SiteLegal path="/termos" />;
}
