import AuthGate from "@/components/templates/AuthGate/AuthGate";
import { appMetadata } from "@/lib/apps";

export const metadata = { title: "Entrar | Ponto União", robots: { index: false, follow: false }, ...appMetadata("admin", true) };

/** A primeira tela do aplicativo instalado. No navegador, lib/boot.js leva a /entrar, a entrada de todos. */
export default function Page() {
  return <AuthGate app="admin" />;
}
