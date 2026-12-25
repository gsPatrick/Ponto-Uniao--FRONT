import AppShell from "@/components/app/AppShell/AppShell";
import { appMetadata } from "@/lib/apps";

export const metadata = { title: "Empresa | Ponto União", robots: { index: false }, ...appMetadata("empresa", true) };

export default function Layout({ children }) {
  return <AppShell area="empresa">{children}</AppShell>;
}
