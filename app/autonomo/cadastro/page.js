import WorkerOnboarding from "@/components/onboarding/WorkerOnboarding/WorkerOnboarding";
import { appMetadata } from "@/lib/apps";

export const metadata = { title: "Seu cadastro | Ponto União", robots: { index: false }, ...appMetadata("autonomo", true) };

export default function Page() {
  return <WorkerOnboarding app="autonomo" />;
}
