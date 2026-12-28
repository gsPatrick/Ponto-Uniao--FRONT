"use client";
/**
 * CompanyAccount: a gestão do negócio, em cinco abas.
 *
 * empresa   apresentação, nota de quem trabalhou, cadastro e contato
 * unidades  endereço, chegada, ocupação e gasto de cada uma
 * gestores  quem acessa e o que cada papel pode fazer
 * pessoas   favoritos, bloqueados e quem já trabalhou aqui
 * cobranca  o mês, as faturas (quando ligadas) e as regras de gasto
 * Só quem pode "conta" ou "pessoas" edita; os outros veem sem editar.
 * Senha, avisos e aparência ficam em Configurações. A aba fica no endereço (?aba=).
 */
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/atoms/Icon/Icon";
import { PageHead } from "@/components/app/Page/Page";
import { EditSheet } from "@/components/app/Settings/Sheets";
import Segmented from "@/components/molecules/Segmented/Segmented";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { ownMissions } from "@/lib/company";
import { BILLING } from "@/lib/rules";
import Billing from "./Billing";
import Managers from "./Managers";
import People from "./People";
import PreviewSheet from "./PreviewSheet";
import Profile from "./Profile";
import Units from "./Units";
import styles from "./CompanyAccount.module.css";

const HOME = "/empresa/conta";
const TABS = [{ id: "empresa", name: "Empresa", View: Profile }, { id: "unidades", name: "Unidades", View: Units }, { id: "gestores", name: "Gestores", View: Managers }, { id: "pessoas", name: "Pessoas", View: People }, { id: "cobranca", name: "Gastos", View: Billing }];
/** Com a fatura ligada, a aba de gastos também cobra. */
const tabsOf = (billing) => TABS.map((t) => (billing && t.id === "cobranca" ? { ...t, name: "Cobrança" } : t));

export default function CompanyAccount() {
  const data = useDemo();
  const [settings, save] = useSettings();
  const [edit, setEdit] = useState(null);
  const [preview, setPreview] = useState(false);
  const wanted = useSearchParams().get("aba");
  const { id, View } = TABS.find((t) => t.id === wanted) || TABS[0];
  const go = (to) => { window.history.replaceState(null, "", to === TABS[0].id ? HOME : `${HOME}?aba=${to}`); window.scrollTo({ top: 0 }); };
  return (
    <>
      <PageHead title="Conta">
        <div className={styles.tools}>
        <Link href="/empresa/documentos" data-guia="aba:/empresa/documentos" className={styles.see}><Icon name="shield" size={22} /><span>Documentos e dados</span></Link>
        <button type="button" className={styles.see} onClick={() => setPreview(true)}><Icon name="eye" size={22} /><span>Como veem a empresa</span></button>
        </div>
      </PageHead>
      <div data-guia="conta">
        <div className={styles.tabs}><Segmented label="Partes da conta" options={tabsOf(BILLING)} value={id} onChange={go} /></div>
        <div key={id} className={styles.view}><View data={data} list={ownMissions(data.missions, settings.unidades)} settings={settings} onEdit={setEdit} /></div>
      </div>
      {edit && <EditSheet item={edit} value={settings[edit.id]} onSave={save} onClose={() => setEdit(null)} />}
      {preview && <PreviewSheet data={data} settings={settings} onClose={() => setPreview(false)} />}
    </>
  );
}
