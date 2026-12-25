"use client";
import { history, useLive } from "@/lib/regras-agora";
import { mudancasDe } from "@/lib/regras-texto/mudancas";
import Rules from "./Rules";
import topics from "./worker";

export default function WorkerRules() { return <Rules area="autonomo" topics={topics(useLive())} versions={mudancasDe("autonomo", history())} />; }
