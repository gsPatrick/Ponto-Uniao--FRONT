"use client";
/** Dinheiro: o que chegou das empresas, o que sai para as pessoas e o que fica com o Ponto União. */
import { PageHead } from "@/components/app/Page/Page";
import { Tabs, useTab } from "@/components/equipe/Kit/Kit";
import useTeam from "@/lib/equipe/useTeam";
import Advances from "./Advances";
import Gain from "./Gain";
import Payouts from "./Payouts";
import TopUps from "./TopUps";

const VIEW = { recargas: TopUps, repasses: Payouts, antecipacoes: Advances, ganho: Gain };
export default function Money() {
  const v = useTeam();
  const f = v.filas;
  const tabs = [{ id: "recargas", name: "Recargas", count: f.recargas.length }, { id: "repasses", name: "Repasses", count: f.semana.length }, { id: "antecipacoes", name: "Antecipações", count: f.antecipacoes.length }, { id: "ganho", name: "Ganho do Ponto União" }];
  const at = useTab(tabs), View = VIEW[at];
  return <><PageHead title="Dinheiro" /><Tabs tabs={tabs} at={at} label="Partes do dinheiro" /><View key={at} v={v} /></>;
}
