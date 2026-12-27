import { notFound } from "next/navigation";
import DesignSystem from "@/components/templates/DesignSystem/DesignSystem";

export const metadata = { title: "Design system | Ponto União" };

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound(); // página interna: só no computador de quem desenvolve
  return <DesignSystem />;
}
