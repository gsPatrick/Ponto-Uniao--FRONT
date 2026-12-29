"use client";
/** O que a equipe decide sobre uma conta. Cada passo diz quem é avisado, o que continua e se dá para voltar atrás. */
import { useState } from "react";
import TextField from "@/components/molecules/TextField/TextField";
import { Choice, Decide, Facts, Names, Soft, Total } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Paged from "@/components/molecules/Paged/Paged";
import { BACK, FREE, IDENTITY, PAPER, quote } from "@/lib/admin/reasons";
import useAdmin from "@/hooks/useAdmin";
import { count, dayShort } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { maskPhone } from "@/lib/validate";
import { act } from "@/services/act";
import { reasonsNow } from "@/services/admin/conteudos";
import { blockBack, blockShop, changeKey, finishClosing, giveBack, giveUpClosing, keyOk, linkManager, markCourse, markShirt, pendingOf, resumeAccount, stopAccount } from "@/services/admin/contas";
import { jobName } from "@/services/admin/demoContas";
import { earningsNow, holdEarning } from "@/services/admin/pix";
import { adminNow } from "@/services/admin/store";
import { AskPaperForm } from "./AskPaper";
import { LinkForm } from "./LinkSheet";
import styles from "./People.module.css";

const whoOf = (f) => (f.area === "empresa" ? "A empresa" : "A pessoa");
function Stop({ f, onBack, onDone }) {
  const shop = f.area === "empresa", n = shop ? f.marcadas.length : f.missoes.agora.length + f.missoes.futuras.length, who = whoOf(f);
  const after = (name) => [name ? `${who} recebe um aviso e lê: ${quote(name)}.` : `${who} recebe um aviso com o motivo que você escolher.`, shop ? "Não publica nem põe saldo. Ainda entra, vê o que tem e fala com o suporte." : "Não reserva nem antecipa. Ainda entra, vê o extrato e recebe o que falta.", n > 0 && (n === 1 ? "1 missão marcada continua de pé." : `${count(n)} marcadas continuam de pé.`), !shop && "Perde o lugar nas turmas que ainda não começaram.", "Dá para reativar quando quiser."].filter(Boolean);
  return <Decide reasons={reasonsNow(shop ? "motivosDaEquipe.desativarEmpresa" : "motivosDaEquipe.desativarAutonomo").map(([id, name]) => [id, name, after(name)])} after={after()} action="Desativar conta" done="Conta desativada." onRun={({ text }) => act("stopAccount", stopAccount, f.id, text)} onBack={onBack} onDone={onDone} />;
}
function Resume({ f, onBack, onDone }) {
  const kept = f.area === "empresa" && blockBack(f), who = whoOf(f);
  return <Decide reasons={BACK} action="Reativar conta" done={kept ? "Conta reativada. Continua bloqueada." : "Conta reativada."} onRun={() => act("resumeAccount", resumeAccount, f.id)} onBack={onBack} onDone={onDone}
    after={kept ? ["A empresa volta, mas continua bloqueada.", `Lê no aviso: ${quote(`Motivo: ${kept.motivo}`)}.`, "Para ela publicar, toque depois em Liberar empresa."] : [`${who} recebe um aviso na hora.`, f.emVerificacao ? "Continua em verificação, até você decidir sobre o documento." : f.area === "empresa" ? "Já pode publicar missões." : "Já pode reservar missões.", "Dá para desativar de novo se precisar."]} />;
}
/** Entregue em mãos, sem pedido, ou marcada por engano. */
function Shirt({ f, onBack, onDone }) {
  const got = !f.camisetaEm;
  return <Decide action={got ? "Sim, recebeu" : "Sim, desmarcar"} done={got ? "Camiseta marcada como recebida." : "Camiseta desmarcada."} onRun={() => act("markShirt", markShirt, f.id, got)} onBack={onBack} onDone={onDone}
    after={got ? ["O check-in da pessoa é liberado na hora.", "Marque só depois de entregar a camiseta.", "Dá para desmarcar se for engano."] : ["Se a camiseta for obrigatória, a pessoa não consegue começar missão nova.", "Quem já está trabalhando continua.", "Dá para marcar de novo."]} />;
}
function Block({ f, onBack, onDone }) {
  const after = (name) => [name ? `A empresa recebe um aviso e lê: ${quote(name)}.` : "A empresa recebe um aviso com o motivo que você escolher.", "Não publica missão nova. As que já existem continuam, e quem trabalhou recebe.", f.origem === "divida" ? "Mesmo pagando a fatura, só volta quando você liberar." : "Só volta quando você liberar."];
  return <Decide reasons={reasonsNow("motivosDaEquipe.bloquearEmpresa").map(([id, name]) => [id, name, after(name)])} after={after()} action="Bloquear empresa" done="Empresa bloqueada." onRun={({ text }) => act("blockShop", blockShop, f.id, true, text)} onBack={onBack} onDone={onDone} />;
}
function Free({ f, onBack, onDone }) {
  return <Decide reasons={FREE} action="Liberar empresa" done="Empresa liberada." onRun={({ text }) => act("blockShop", blockShop, f.id, false, text)} onBack={onBack} onDone={onDone}
    after={[f.emVerificacao ? "Sai do bloqueio, mas continua sem publicar até a verificação terminar." : "A empresa recebe um aviso e volta a publicar na hora.", f.vencidas.length > 0 && "As faturas vencidas continuam em aberto.", "O motivo fica só com a equipe."].filter(Boolean)} />;
}
const KINDS = [["email", "E-mail"], ["telefone", "Celular"], ["cpf", "CPF"]];
function Key({ f, onBack, onDone }) {
  const [tipo, setTipo] = useState("email"), [chave, setChave] = useState(""), ok = keyOk(tipo, chave), wrong = chave.length > 5 && !ok;
  return (
    <Decide ask="Como você confirmou quem é?" reasons={IDENTITY} password ready={ok} action="Trocar chave" done="Chave Pix trocada." onBack={onBack} onDone={onDone} onRun={({ text, senha }) => act("changeKey", changeKey, f.id, { tipo, chave, senha, identidade: text })}
      after={["Os próximos Pix vão para a chave nova, também os que já estão na fila.", "A pessoa recebe um aviso no aplicativo e um e-mail.", "O Pix fica com alerta de chave trocada, para você conferir antes de pagar."]}>
      <Facts rows={[["Chave de hoje", f.chave.texto]]} />
      <div className={styles.group}><h3>Qual é a chave nova?</h3><Choice label="Tipo da chave" options={KINDS} value={tipo} onChange={(t) => { setTipo(t); setChave(""); }} />
        {tipo === "cpf" ? <p className={styles.note}>Vale o CPF do cadastro. Não precisa escrever.</p> : <TextField label={tipo === "email" ? "E-mail da pessoa" : "Celular da pessoa"} type={tipo === "email" ? "email" : "tel"} inputMode={tipo === "email" ? "email" : "tel"} autoComplete="off" value={chave} onChange={(e) => setChave(tipo === "email" ? e.target.value : maskPhone(e.target.value))} state={wrong ? "error" : "idle"} error={tipo === "email" ? "Confira o e-mail." : "Confira o número, com o DDD."} />}</div>
    </Decide>
  );
}
function GiveBack({ f, onBack, onDone }) {
  const [code, setCode] = useState(""), last = pendingOf(f.id).every((p) => p.id === "saldo");
  return (
    <Decide action={last ? "Confirmar e encerrar" : "Confirmar devolução"} done={last ? "Empresa encerrada." : "Devolução anotada."} ready={code.trim().length >= 3} onRun={() => act("giveBack", giveBack, f.id, code)} onBack={onBack} onDone={onDone}
      after={["Só confirme se o Pix para a empresa já saiu. O sistema não paga por aqui.", "O saldo da empresa vai a zero.", last ? "Não falta mais nada: a empresa é encerrada agora e não volta." : "O encerramento continua esperando o que falta.", "A empresa recebe um aviso."]}>
      <Total label="Devolver para a empresa" value={f.saldo} />
      <TextField label="Número do comprovante" autoComplete="off" value={code} maxLength={60} onChange={(e) => setCode(e.target.value)} hint="Está no comprovante do Pix que você fez." />
    </Decide>
  );
}
const Finish = ({ f, onBack, onDone }) => <Decide action="Encerrar empresa" done="Empresa encerrada." onRun={() => act("finishClosing", finishClosing, f.id)} onBack={onBack} onDone={onDone} after={["A empresa recebe um aviso e um e-mail.", "Ninguém da empresa entra mais.", "O histórico de missões e pagamentos fica guardado.", "Não dá para desfazer."]} />;
const Stay = ({ f, onBack, onDone }) => <Decide action="Manter aberta" done="Empresa mantida aberta." onRun={() => act("giveUpClosing", giveUpClosing, f.id)} onBack={onBack} onDone={onDone} after={["O pedido de encerramento é cancelado.", f.situacao === "ativa" && !f.emVerificacao ? "A empresa volta a publicar na hora e recebe um aviso." : "A empresa recebe um aviso, e continua parada pelo outro motivo.", "Se mudar de ideia, ela pede de novo."]} />;
const Link = ({ f, data: g, onBack, onDone }) => <><Facts rows={[["Quem", g.nome], ["Na empresa", g.papel], ["E-mail", g.email], ["Procuração", PAPER[g.procuracao]]]} /><LinkForm g={g} onSave={(link, text) => linkManager(f.id, g.id, link, text)} onBack={onBack} onDone={onDone} /></>;
const Ask = ({ f, onBack, onDone }) => <AskPaperForm conta={f} onBack={onBack} onDone={onDone} />;
const HOLD = [["horas", "Conferindo as horas trabalhadas com a loja"], ["escala", "Entrada e saída não batem com a missão"], ["repetido", "O valor pode ter sido contado duas vezes"]];
/** Primeiro qual missão, depois o motivo. O que já saiu em Pix não aparece. */
function Hold({ f, onBack, onDone }) {
  useAdmin(adminNow);
  const [id, setId] = useState(null), { loading, lost, itens } = earningsNow(f.id), free = itens.filter((x) => !x.preso).map((e) => ({ ...e, name: jobName(e.name) })), x = free.find((e) => e.id === id), held = itens.length - free.length;
  if (x) return (
    <Decide reasons={HOLD} action={`Segurar ${brl(x.valor)}`} done="Valor retido. A pessoa foi avisada." onBack={() => setId(null)} onDone={onDone} onRun={({ text }) => act("holdEarning", holdEarning, f.id, x.id, text)}
      after={["Este valor sai do próximo Pix e fica em Retidos até você decidir.", "Os outros ganhos da pessoa continuam normais.", "Ela recebe um aviso de que o valor está em análise.", "Depois você paga tudo ou desconta uma parte."]}>
      <Facts rows={[["Missão", x.name], ["Loja", x.place], ["Dia", dayShort(x.date)], ["Valor", brl(x.valor)]]} />
    </Decide>
  );
  return (
    <>
      {loading ? <Soft>Buscando os ganhos.</Soft> : lost ? <Soft>Não deu para buscar os ganhos agora. Feche e tente de novo.</Soft> : !free.length ? <Soft>Nada para segurar. Só aparece aqui o que a loja já confirmou e ainda não saiu em um Pix.</Soft> : <>
        <Soft>Qual valor você quer segurar?</Soft>
        <Paged items={free} size={6} label="Páginas dos ganhos">{(part) => <Names items={part.map((e) => ({ id: e.id, name: `${e.name}, ${e.place}`, text: dayShort(e.date), value: e.valor, onOpen: () => setId(e.id) }))} />}</Paged>
      </>}
      {held > 0 && <Soft>{count(held, "valor já está retido", "valores já estão retidos")}.</Soft>}
      <Button full variant="secondary" onClick={onBack}>Voltar</Button>
    </>
  );
}
/** Treinamento dado na loja ou com a equipe, sem turma. */
function Course({ f, data: c, onBack, onDone }) {
  const off = ["curso", "turma", "equipe"].includes(c.origem);
  return <Decide action={off ? "Sim, desmarcar" : "Sim, concluiu"} done={off ? "Treinamento desmarcado." : "Treinamento confirmado."} onRun={() => act("markCourse", markCourse, f.id, c.id, !off)} onBack={onBack} onDone={onDone}
    after={off ? [`${c.name} deixa de valer para reserva nova.`, "O que a pessoa já reservou continua.", "Para valer de novo, ela refaz ou você confirma aqui."] : [`${c.name} passa a valer na hora, e a pessoa recebe um aviso.`, "Confirme só quem fez o treinamento.", "Dá para desmarcar se for engano."]} />;
}
export const STEPS = {
  curso: { title: () => "Treinamento", Form: Course },
  camiseta: { title: (f) => (f.camisetaEm ? "Desmarcar camiseta" : "Camiseta recebida"), Form: Shirt },
  segurar: { title: () => "Segurar um ganho", Form: Hold },
  parar: { title: () => "Desativar conta", Form: Stop }, voltar: { title: () => "Reativar conta", Form: Resume }, bloquear: { title: () => "Bloquear empresa", Form: Block }, liberar: { title: () => "Liberar empresa", Form: Free },
  chave: { title: () => "Trocar chave Pix", Form: Key }, pedir: { title: () => "Pedir documento", Form: Ask }, ligar: { title: () => "Ligação com a empresa", Form: Link },
  devolver: { title: () => "Devolver o saldo", Form: GiveBack }, encerrar: { title: () => "Encerrar empresa", Form: Finish }, ficar: { title: () => "Manter a empresa aberta", Form: Stay },
};
