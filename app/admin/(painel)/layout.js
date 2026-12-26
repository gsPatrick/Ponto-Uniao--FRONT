import AdminFrame from "@/components/admin/AdminFrame/AdminFrame";
import { appMetadata } from "@/lib/apps";

export const metadata = { title: "Ponto União", robots: { index: false, follow: false }, ...appMetadata("admin", true) };

export default function Layout({ children }) {
  return <AdminFrame>{children}</AdminFrame>;
}
