import { Suspense } from "react";
import Accounts from "@/components/equipe/Accounts/Accounts";

export const metadata = { title: "Contas | Painel Ponto União" };
export default function Page() { return <Suspense><Accounts /></Suspense>; }
