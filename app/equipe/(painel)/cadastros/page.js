import { Suspense } from "react";
import Signups from "@/components/equipe/Signups/Signups";

export const metadata = { title: "Cadastros | Painel Ponto União" };
export default function Page() { return <Suspense><Signups /></Suspense>; }
