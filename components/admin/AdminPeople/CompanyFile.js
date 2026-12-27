"use client";
/** Os assuntos da ficha de uma empresa, e o que falta quando ela quer encerrar. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Paged from "@/components/molecules/Paged/Paged";
import { Alert, Facts, Names, Part, Soft } from "@/components/admin/Kit";
import { ago } from "@/lib/admin/queues";
import { since } from "@/lib/admin/accounts";
import { linkName } from "@/lib/admin/reasons";
import { count, dayShort, time } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { pendingOf } from "@/services/admin/contas";
import { Papers } from "./FilePapers";
import { Story } from "./FileStory";
import styles from "./People.module.css";

const Some = ({ items, none, label }) => (items.length ? <Paged items={items} size={6} label={label}>{(part) => <Names items={part} />}</Paged> : <Soft>{none}</Soft>);
const minus = (v) => (v < 0 ? `−\u00a0${brl(-v)}` : v), BILL = { vencida: "Venceu", aberta: "Vence", paga: "Paga, vencia" }, MISSION = { proxima: "Publicada", acontecendo: "Acontecendo agora", encerrada: "Encerrada", cancelada: "Cancelada" };
/** Onde a equipe resolve cada pendência. */
const FIX = { recarga: ["/admin/recargas", "Conferir a recarga"], contestacao: ["/admin/contestacoes", "Responder a contestação"], verificacao: ["/admin/verificacao", "Decidir a verificação"], fatura: ["/admin/faturas", "Ver as faturas"] };

/** Quem pediu para encerrar: o que falta, quem resolve e o próximo passo. */
export function Leaving({ f, go }) {
  const left = pendingOf(f.id), money = left.find((p) => p.id === "saldo"), mine = left.filter((p) => p.id !== "saldo");
  return (
    <Alert title={`Pediu para encerrar ${ago(f.saidaPedidaEm)}`}>
      <p>{left.length ? "Só dá para encerrar quando não faltar nada:" : "Não falta nada. Já dá para encerrar."}</p>
      {left.length > 0 && <ul className={styles.left}>{left.map((p) => <li key={p.id}><Icon name={p.quem === "equipe" ? "edit" : "clock"} size={22} /><span><strong>{p.texto}{p.valor ? `: ${brl(p.valor)}` : p.quantos > 1 ? ` (${p.quantos})` : ""}</strong><span>{p.quem === "equipe" ? "Você resolve." : "A empresa resolve."}</span>{FIX[p.id] && <> <Link href={FIX[p.id][0]}>{FIX[p.id][1]}</Link></>}</span></li>)}</ul>}
      <div className={styles.pairOf}>
        {money ? <Button full onClick={() => go("devolver")}>{mine.length ? "Já devolvi o saldo" : "Devolvi o saldo, encerrar"}</Button> : !left.length && <Button full onClick={() => go("encerrar")}>Encerrar empresa</Button>}
        <Button full variant="secondary" onClick={() => go("ficar")}>A empresa desistiu de sair</Button>
      </div>
    </Alert>
  );
}
function Summary({ f }) {
  const late = f.vencidas.reduce((t, b) => t + Math.round(b.left * 100), 0) / 100;
  return <Part title="Resumo"><Facts rows={[["No Ponto União desde", since(f.criadoEm)], ["Tipo de negócio", f.tipo], ["Responsável", f.responsavel], ["Unidades", f.unidades.length], ["Missões marcadas", f.marcadas.length ? count(f.marcadas.length) : "Nenhuma"], f.modo === "saldo" ? ["Saldo livre", minus(f.saldo) === f.saldo ? brl(f.saldo) : minus(f.saldo)] : ["Como paga", "Por fatura"], ["Faturas vencidas", late ? brl(late) : "Nenhuma"]]} /></Part>;
}
function Team({ f, go }) {
  return (
    <>
      <Part title="Quem cuida da empresa"><Names items={f.gestores.map((g) => ({ id: g.id, name: g.nome, face: true, text: `${g.papel}. ${g.vinculo ? linkName(g.vinculo) : "Falta dizer a ligação"}`, ...(f.situacao !== "encerrada" && { onOpen: () => go("ligar", g) }) }))} />{f.situacao !== "encerrada" && <p className={styles.hint}>Toque em alguém para dizer se é sócio, procurador ou convidado.</p>}</Part>
      <Part title="Unidades"><Some items={f.unidades.map((u) => ({ id: u.id, name: u.name, text: u.endereco }))} label="Páginas das unidades" /></Part>
    </>
  );
}
function Missions({ f }) {
  const router = useRouter(), order = { acontecendo: 0, proxima: 1 }, list = [...f.missoes].sort((a, b) => (order[a.state] ?? 2) - (order[b.state] ?? 2) || (order[a.state] === undefined ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  return <Part title="Missões"><Some items={list.map((m) => ({ id: m.id, name: `${m.name}, ${m.unidade.nome}`, text: `${dayShort(m.date)}, ${time(m)}. ${MISSION[m.state] || "Encerrada"}, ${m.reservadas} de ${count(m.seats, "lugar", "lugares")}`, onOpen: () => router.push(`/admin/missoes?abrir=${m.id}`) }))} none="Nenhuma missão publicada ainda." label="Páginas das missões" /></Part>;
}
function Money({ f }) {
  const router = useRouter(), order = { vencida: 0, aberta: 1, paga: 2 }, bills = [...f.faturas].sort((a, b) => order[a.state] - order[b.state] || b.vencimento.localeCompare(a.vencimento));
  return (
    <>
      {f.modo === "saldo" && <Part title="Saldo de cada unidade"><Some items={f.unidades.map((u) => ({ id: u.id, name: u.name, text: u.reservado ? `${brl(u.reservado)} reservados em missões` : "Nada reservado", value: minus(u.value), ...(f.situacao !== "encerrada" && { onOpen: () => router.push(`/admin/saldos?aba=todas&abrir=${u.id}`) }) }))} label="Páginas do saldo" /></Part>}
      <Part title="Faturas"><Some items={bills.map((b) => ({ id: b.id, name: b.name, text: `${BILL[b.state]} ${dayShort(b.vencimento).toLowerCase()}`, value: b.state === "paga" ? b.total : b.left, onOpen: () => router.push(`/admin/faturas?abrir=${b.id}`) }))} none={f.modo === "saldo" ? "Nenhuma. Esta empresa paga antes, com saldo." : "Nenhuma fatura ainda."} label="Páginas das faturas" /></Part>
    </>
  );
}
export const COMPANY = [["resumo", "Resumo", Summary], ["equipe", "Equipe", Team], ["missoes", "Missões", Missions], ["dinheiro", "Dinheiro", Money], ["documentos", "Documentos", Papers], ["historico", "Histórico", Story]];
