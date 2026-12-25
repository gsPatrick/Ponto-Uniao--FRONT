import { Suspense } from "react";
import Requests from "@/components/equipe/Requests/Requests";

export const metadata = { title: "Pedidos | Painel Ponto União" };
export default function Page() { return <Suspense><Requests /></Suspense>; }
