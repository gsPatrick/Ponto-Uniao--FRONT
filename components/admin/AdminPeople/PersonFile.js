"use client";
/** Os assuntos da ficha de quem trabalha. Cada um mostra o que as outras páginas sabem desta pessoa. */
import { dot } from "@/lib/admin/queues";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Paged from "@/components/molecules/Paged/Paged";
import { Facts, Names, Part, Soft } from "@/components/admin/Kit";
import { done, since } from "@/lib/admin/accounts";
import { dayOf as low } from "@/lib/admin/money";
import { count, dayShort, time } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { jobName } from "@/services/admin/demoContas";
import { Papers } from "./FilePapers";
import { Story } from "./FileStory";
import styles from "./People.module.css";

const STATE = { enviando: "Para fazer", falhou: "Falhou", pago: "Feito", devolvido: "Devolvido" }, KEY = { cpf: "CPF", telefone: "Celular", celular: "Celular", email: "E-mail", aleatoria: "Chave aleatória" };
/** Quem ainda não pôs a chave não tem tipo: só o texto. */
const keyText = ({ tipo, texto }) => [KEY[tipo], texto].filter(Boolean).join(", ");
const Some = ({ items, none, size = 6, label }) => (items.length ? <Paged items={items} size={size} label={label}>{(part) => <Names items={part} />}</Paged> : <Soft>{none}</Soft>);
function Summary({ f }) {
  return <Part title="Resumo"><Facts rows={[["No Ponto União desde", since(f.criadoEm)], ["Funções", f.funcoes.map(jobName).join(", ")], ["Missões", done(f.missoesFeitas)], ["Nota das lojas", f.nota ? f.nota.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "Ainda sem nota"], ["Camiseta", f.camisetaEm ? `Recebida ${/^\d|,/.test(low(f.camisetaEm)) ? "em " : ""}${low(f.camisetaEm)}` : "Ainda não recebeu"], ["Faltas", f.faltas ? count(f.faltas, "falta", "faltas") : "Nenhuma"], ["Para receber", f.naFila || f.semPix ? brl(f.naFila + (f.semPix || 0)) : "Nada agora"], ["Chave Pix", keyText(f.chave)]]} /></Part>;
}
function Missions({ f }) {
  const line = (m) => ({ id: m.id, name: `${m.role}, ${m.place}`, text: `${m.unit}. ${dayShort(m.date)}, ${time(m)}` });
  return (
    <>
      {f.missoes.agora.length > 0 && <Part title="Trabalhando agora"><Names items={f.missoes.agora.map(line)} /></Part>}
      <Part title="Marcadas"><Some items={f.missoes.futuras.map(line)} none="Nenhuma missão marcada." label="Páginas das missões" /></Part>
      <Part title="Faltas"><Some items={f.listaDeFaltas.map((x) => ({ id: x.id, name: `${x.mission.name}, ${x.place}`, text: `${dayShort(x.mission.date)}. ${x.vez}ª falta${x.suspensao ? `, suspensa até ${low(x.suspensao.ate)}` : ""}` }))} none="Nenhuma falta." label="Páginas das faltas" /></Part>
      {f.notas.length > 0 && <Part title="Notas que contestou"><Some items={f.notas.map((n) => ({ id: n.id, name: `${count(n.nota.stars, "estrela", "estrelas")}, ${n.loja}`, text: `${dot(n.motivo)} ${n.feito ? (n.feito === "retirada" ? "Retirada" : "Mantida") : "Esperando resposta"}` }))} label="Páginas das notas" /></Part>}
    </>
  );
}
function Money({ f }) {
  const router = useRouter(), pix = [...f.pix].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <Part title="Dinheiro"><Facts rows={[["Para fazer", brl(f.naFila)], f.semPix > 0 && ["Confirmado, entra no próximo Pix", brl(f.semPix)], f.voltou > 0 && ["Voltou e precisa de outro Pix", brl(f.voltou)], f.retido > 0 && ["Retido", brl(f.retido)], ["Já recebeu", brl(f.recebido)], ["Chave Pix", keyText(f.chave)]].filter(Boolean)} />
        {!f.podeTrocarChave && <p className={styles.hint}>Com a conta ativa, só a própria pessoa troca a chave.</p>}
        {f.retido > 0 && <p className={styles.links}><Link href="/admin/retidos">Ver valores retidos</Link></p>}</Part>
      <Part title="Pix"><Some items={pix.map((p) => ({ id: p.id, name: p.early ? "Antecipação" : "Pix da semana", text: `${STATE[p.situacao] || "Em andamento"}. ${dayShort(p.date)}`, value: p.total, onOpen: () => router.push(`/admin/pix?abrir=${p.id}`) }))} none="Nenhum Pix ainda. O primeiro aparece quando uma loja confirmar as horas." label="Páginas do Pix" /></Part>
    </>
  );
}
const HOW = { curso: "Concluiu no aplicativo", turma: "Concluiu na turma", equipe: "Confirmado pela equipe", carteira: "Liberado pela carteira de trabalho" };
/** Os feitos primeiro. Tocar confirma ou desmarca, com uma pergunta antes. */
function Training({ f, go }) {
  const items = [...f.cursos].sort((a, b) => !!b.origem - !!a.origem).map((c) => ({ id: c.id, name: c.name, text: c.origem ? `${HOW[c.origem] ?? "Concluído"}${c.em ? `, ${low(c.em)}` : ""}` : "Ainda não fez", act: c.origem && c.origem !== "carteira" ? "Desmarcar" : "Confirmar", onOpen: () => go("curso", c) }));
  return <Part title="Treinamentos"><p className={styles.hint}>Deu o treinamento por fora? Toque no curso para confirmar.</p><Some items={items} size={8} none="Nenhum curso no sistema." label="Páginas dos treinamentos" /></Part>;
}
export const PERSON = [["resumo", "Resumo", Summary], ["cursos", "Treinamentos", Training], ["missoes", "Missões", Missions], ["dinheiro", "Dinheiro", Money], ["documentos", "Documentos", Papers], ["historico", "Histórico", Story]];
