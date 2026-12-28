"use client";
/** WorkerCommunity: as conversas de quem trabalha pelo Ponto União e as dicas da equipe, em duas abas. */
import { useSearchParams } from "next/navigation";
import { PageHead } from "@/components/app/Page/Page";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Talk from "./Talk";
import TipsWall from "./TipsWall";
import styles from "./WorkerCommunity.module.css";

const TABS = [{ id: "conversas", name: "Conversas", View: Talk, text: "Quem trabalha pelo Ponto União, trocando experiência." }, { id: "dicas", name: "Dicas", View: TipsWall, text: "Dicas curtas da equipe do Ponto União para o dia a dia nas lojas." }];

export default function WorkerCommunity() {
  const wanted = useSearchParams().get("aba");
  const tab = TABS.find((t) => t.id === wanted) || TABS[0];
  const go = (id) => { window.history.replaceState(null, "", id === TABS[0].id ? "/autonomo/comunidade" : `/autonomo/comunidade?aba=${id}`); window.scrollTo({ top: 0 }); };
  return (
    <>
      <PageHead title="Comunidade" text={tab.text} back={{ href: "/autonomo/perfil", name: "Voltar ao Perfil" }} />
      <div data-guia="comunidade">
        <div className={styles.tabs}><Segmented label="Partes da Comunidade" options={TABS} value={tab.id} onChange={go} /></div>
        <tab.View key={tab.id} />
      </div>
    </>
  );
}
