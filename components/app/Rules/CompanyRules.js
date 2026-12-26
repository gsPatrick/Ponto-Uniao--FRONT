"use client";
import useFeeName from "@/hooks/useFeeName";
import { history, useLive } from "@/lib/regras-agora";
import { mudancasDe } from "@/lib/regras-texto/mudancas";
import Rules from "./Rules";
import topics from "./company";

export default function CompanyRules() { return <Rules area="empresa" topics={topics(useLive())} versions={mudancasDe("empresa", history(), useFeeName())} />; }
