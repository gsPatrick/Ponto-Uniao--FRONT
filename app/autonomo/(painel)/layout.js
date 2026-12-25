import AppShell from "@/components/app/AppShell/AppShell";
import { appMetadata } from "@/lib/apps";

export const metadata = { title: "Autônomo | Ponto União", robots: { index: false }, ...appMetadata("autonomo", true) };

export default function Layout({ children }) {
  return <AppShell area="autonomo">{children}</AppShell>;
}
