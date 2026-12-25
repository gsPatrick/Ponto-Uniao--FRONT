import { Suspense } from "react";
import Home from "@/components/equipe/Home/Home";

export const metadata = { title: "Início | Painel Ponto União" };
export default function Page() { return <Suspense><Home /></Suspense>; }
