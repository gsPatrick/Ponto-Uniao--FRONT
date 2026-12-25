import { Suspense } from "react";
import Money from "@/components/equipe/Money/Money";

export const metadata = { title: "Dinheiro | Painel Ponto União" };
export default function Page() { return <Suspense><Money /></Suspense>; }
