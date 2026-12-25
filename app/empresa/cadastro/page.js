import CompanyOnboarding from "@/components/onboarding/CompanyOnboarding/CompanyOnboarding";
import { appMetadata } from "@/lib/apps";

export const metadata = { title: "Cadastro da empresa | Ponto União", robots: { index: false }, ...appMetadata("empresa", true) };

export default function Page() {
  return <CompanyOnboarding app="empresa" />;
}
