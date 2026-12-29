"use client";
/**
 * WorkerEarnings: o dinheiro da pessoa em quatro abas.
 *
 * resumo   próximo Pix, antecipar, caminho do dinheiro e meta da semana
 * extrato  todos os Pix, busca, informe do ano, contestações e dúvidas
 * analise  de onde vem: função, dia e loja
 * gastos   o que a pessoa gasta, guarda e quanto sobra
 * A aba fica no endereço (?aba=), então dá para abrir direto nela.
 */
import { pauseOf } from "@/services/missions";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/atoms/Icon/Icon";
import { PageHead } from "@/components/app/Page/Page";
import Problem from "@/components/app/Problem/Problem";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { GoalSheet } from "@/components/worker/WorkerHome/Sheets";
import useAction from "@/hooks/useAction";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { partOn } from "@/lib/parts";
import { exportStatement } from "@/services/money";
import { useRules } from "@/services/rules";
import Costs from "./Costs";
import Extract from "./Extract";
import Insights from "./Insights";
import Overview from "./Overview";
import { OffCard } from "./Alerts";
import { HoldSheet } from "./Holds";
import KeySheet from "./KeySheet";
import moneyOf from "./money";
import { Hidden, mask } from "./parts";
import { AdvanceSheet, ContestSheet, CostSheet, ReceiptSheet } from "./Sheets";
import styles from "./WorkerEarnings.module.css";

const TABS = [{ id: "resumo", name: "Resumo", View: Overview }, { id: "extrato", name: "Extrato", View: Extract }, { id: "analise", name: "Análise", View: Insights }, { id: "gastos", name: "Gastos", View: Costs }];

export default function WorkerEarnings() {
  const data = useDemo();
  const [settings] = useSettings();
  const [hidden, setHidden] = useState(settings.ocultar);
  const [sheet, setSheet] = useState(null);
  const wanted = useSearchParams().get("aba");
  const tab = TABS.find((t) => t.id === wanted) || TABS[0];
  const go = (id) => { window.history.replaceState(null, "", id === TABS[0].id ? "/autonomo/ganhos" : `/autonomo/ganhos?aba=${id}`); window.scrollTo({ top: 0 }); };
  const close = () => setSheet(null);

  const { run, status, problem } = useAction();
  const canAdvance = partOn("antecipacao", useRules().values);
  const money = moneyOf(data, settings, canAdvance);
  const hold = sheet?.id === "retido" && money.holds.find((h) => h.id === sheet.hold);
  const save = () => (money.sent.length ? run(() => act("exportStatement", exportStatement, "extrato", money.sent)) : notify("O extrato começa no seu primeiro Pix."));

  return (
    <Hidden.Provider value={hidden}>
      <PageHead title="Ganhos">
        <div className={styles.tools}>
          <button type="button" aria-pressed={hidden} onClick={() => setHidden(!hidden)}><Icon name="eye" size={22} /><span>{hidden ? "Mostrar valores" : "Ocultar valores"}</span></button>
          {tab.id !== "extrato" && <button type="button" aria-busy={status === "loading"} onClick={save}><Icon name="download" size={22} /><span>Baixar extrato</span></button>}
        </div>
      </PageHead>
      {tab.id !== "extrato" && <Problem problem={problem} onRetry={save} />}
      <div data-guia="aba">
        <div className={styles.tabs}><Segmented label="Partes de Ganhos" options={TABS} value={tab.id} onChange={go} /></div>
        {money.off && <OffCard advance={canAdvance} />}
        <tab.View key={tab.id} data={data} settings={settings} money={money} hidden={hidden} onSheet={setSheet} onTab={go} />
      </div>

      {sheet?.id === "antecipar" && <AdvanceSheet pause={pauseOf(data)} items={money.confirmed} pix={mask(settings.pix)} next={money.next.date} onKey={() => setSheet({ id: "chave" })} onClose={close} />}
      {sheet?.id === "chave" && <KeySheet pix={settings.pix} next={money.next.date} onClose={close} />}
      {sheet?.id === "pix" && <ReceiptSheet pix={sheet.pix} account={mask(settings.pix)} onContest={money.off ? null : () => setSheet({ id: "contestar", pix: sheet.pix })} onClose={close} />}
      {sheet?.id === "contestar" && <ContestSheet pixes={sheet.pix ? [sheet.pix] : money.pixes} asked={settings.contestados} onClose={close} />}
      {hold && <HoldSheet hold={hold} advance={canAdvance} off={money.off} onClose={close} />}
      {sheet?.id === "gasto" && <CostSheet gasto={sheet.gasto} tipo={sheet.tipo} onClose={close} />}
      {sheet?.id === "meta" && <GoalSheet value={settings.meta} onClose={close} />}
    </Hidden.Provider>
  );
}
