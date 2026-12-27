"use client";
/** Uso do aplicativo: quais telas as pessoas mais abrem, e em que aparelho. Só contagem, e só de quem aceitou ajudar. */
import { useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { Blank, Filters, Head, Level, Soft, Sum } from "@/components/admin/Kit";
import useAdmin from "@/hooks/useAdmin";
import { adminNow } from "@/services/admin/store";
import { usageNow } from "@/services/admin/uso";
import styles from "./Usage.module.css";

/** As telas que a API conta (app.schema.js, TELAS), com nome e ícone. */
const SCREENS = {
  inicio: ["Início", "home"], missoes: ["Missões", "list"], ganhos: ["Ganhos", "wallet"], perfil: ["Perfil", "user"], documentos: ["Documentos", "doc"], comunidade: ["Comunidade", "team"], camiseta: ["Camiseta", "shirt"], regras: ["Regras", "help"],
  pausa: ["Conta em pausa", "clock"], configuracoes: ["Configurações", "settings"], vida: ["Vida", "heart"], nova: ["Publicar missão", "plus"], faturas: ["Faturas e saldo", "wallet"], conta: ["Conta da empresa", "store"],
};
const DEVICE = { celular: ["Celular", "mobile"], computador: ["Computador", "computer"], tablet: ["Tablet", "tablet"] }, WHO = { autonomo: "Autônomos", empresa: "Empresas" };
const DAYS = [["7", "7 dias"], ["30", "30 dias"], ["90", "90 dias"]], AREAS = [["", "Todos"], ["autonomo", "Autônomos"], ["empresa", "Empresas"]];
const times = (n) => `${n.toLocaleString("pt-BR")} ${n === 1 ? "vez" : "vezes"}`, part = (n, of) => { const p = (n / of) * 100; return p > 0 && p < 1 ? "menos de 1%" : `${Math.round(p)}%`; };

function Bars({ label, rows, of }) {
  return <ul className={styles.bars} aria-label={label}>{rows.map(({ id, name, icon, text, n, say }) => <li key={id}><span className={styles.icon}><Icon name={icon} size={22} /></span><div><p><strong>{name}</strong>{text && <span>{text}</span>}</p><Level at={n} of={of} text={say} /></div></li>)}</ul>;
}
export default function AdminUsage() {
  useAdmin(adminNow);
  const [days, setDays] = useState("30"), [area, setArea] = useState(""), use = usageNow(Number(days), area), top = use?.telas?.[0]?.vezes || 1;
  return (
    <>
      <Head title="Uso do aplicativo" text="Quais telas as pessoas mais abrem. Ajuda a saber o que melhorar primeiro." />
      <div className={styles.period}><Segmented label="Período" options={DAYS.map(([id, name]) => ({ id, name }))} value={days} onChange={setDays} /></div>
      <Filters tabs={AREAS} tab={area} onTab={setArea} />
      {use?.lost ? <Blank>Não deu para buscar os números agora. Confira a internet e abra a página de novo.</Blank> : !use ? <p className={styles.wait} role="status">Buscando os números.</p> : !use.total ? <Blank>Ainda não há nada para contar neste período. Os números aparecem quando as pessoas ligam “Ajudar a melhorar o aplicativo” nas Configurações.</Blank> : <>
        <Sum label={`Telas abertas em ${days} dias`} value={use.total.toLocaleString("pt-BR")}><b>{part(use.instalado, use.total)}</b> pelo aplicativo instalado. O resto, pelo navegador.</Sum>
        <div className={styles.pair}>
          <section className={styles.box} aria-label="Telas mais abertas"><h2>Telas mais abertas</h2><Bars key={`${days}${area}`} label="Telas" of={top} rows={use.telas.map((t) => ({ id: `${t.area}-${t.tela}`, name: SCREENS[t.tela]?.[0] ?? "Outra tela", icon: SCREENS[t.tela]?.[1] ?? "phone", text: area ? "" : WHO[t.area], n: t.vezes, say: times(t.vezes) }))} /></section>
          <section className={styles.box} aria-label="Em qual aparelho"><h2>Em qual aparelho</h2><Bars key={`${days}${area}`} label="Aparelhos" of={use.total} rows={use.aparelhos.map((a) => ({ id: a.aparelho, name: DEVICE[a.aparelho]?.[0] ?? "Outro", icon: DEVICE[a.aparelho]?.[1] ?? "phone", n: a.vezes, say: part(a.vezes, use.total) }))} />
            <Soft>Conta só quem ligou “Ajudar a melhorar o aplicativo”. O sistema guarda quantas vezes, nunca quem abriu.</Soft></section>
        </div>
      </>}
    </>
  );
}
