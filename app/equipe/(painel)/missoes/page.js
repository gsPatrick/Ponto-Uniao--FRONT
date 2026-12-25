import { Suspense } from "react";
import Missions from "@/components/equipe/Missions/Missions";

export const metadata = { title: "Missões | Painel Ponto União" };
export default function Page() { return <Suspense><Missions /></Suspense>; }
