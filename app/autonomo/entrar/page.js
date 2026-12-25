import AuthGate from "@/components/templates/AuthGate/AuthGate";
import { appMetadata } from "@/lib/apps";

export const metadata = { title: "Entrar | Ponto União", robots: { index: false }, ...appMetadata("autonomo", true) };

/** A primeira tela do aplicativo. */
export default function Page() {
  return <AuthGate app="autonomo" />;
}
