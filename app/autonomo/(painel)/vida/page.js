import { redirect } from "next/navigation";
import WorkerLife from "@/components/worker/WorkerLife/WorkerLife";
import { LIFE } from "@/lib/rules";

export const metadata = { title: "Vida | Ponto União" };

export default function Page() {
  if (!LIFE) redirect("/autonomo/perfil");
  return <WorkerLife />;
}
