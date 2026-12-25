"use client";
/** Um pedido e a resposta. O que a tela pergunta muda com o tipo; o caminho é sempre o mesmo. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Decide from "@/components/equipe/Decide/Decide";
import { Cash, Done, Effect, Facts, Marks } from "@/components/equipe/Kit/Kit";
import Conversation from "@/components/app/Support/Conversation";
import useAttachments from "@/components/app/Support/useAttachments";
import Compare from "@/components/equipe/Signups/Compare";
import Paper from "@/components/equipe/Signups/Paper";
import { Leftover, missions } from "@/components/equipe/Accounts/Bookings";
import { fraudLocks, NO_REASON, reasonReady } from "@/lib/equipe/refusal";
import Refusal from "./Refusal";
import { ASK_STATE, ASKS, cents, toMoney, when } from "@/lib/equipe/say";
import { jobName } from "@/lib/equipe/samples";
import { brl } from "@/lib/themes";
import { useRules } from "@/services/rules";
import { answer, answerCard, answerDoc, answerValue, cancelBookings } from "@/services/equipe/actions";

const TALK = [{ id: "responder", name: "Responder", text: "O pedido continua aberto." }, { id: "encerrar", name: "Responder e encerrar", text: "O assunto já foi resolvido." }];
const PROOF = [{ id: "sim", name: "Aceitar" }, { id: "envio", name: "Erro de envio", text: "Foto ruim, arquivo errado ou incompleto. Dá para mandar de novo." }, { id: "fraude", name: "Suspeita de fraude", text: "O documento parece falso ou alterado." }];
const VALUE = [{ id: "sim", name: "Aceitar e pagar a diferença" }, { id: "nao", name: "Manter o valor" }];

export default function Request({ v, first, onClose }) {
  const p = v.pedidos.find((x) => x.id === first.id) || first, c = v.conta(p), asked = first.funcoes || [];
  const [roles, setRoles] = useState(asked);
  const [credit, setCredit] = useState("");
  const [paper, setPaper] = useState(false);
  const [done, setDone] = useState("");
  const [bad, setBad] = useState(NO_REASON);
  const [picked, setPicked] = useState([]);
  const [left, setLeft] = useState([]);
  const [total, setTotal] = useState(0);
  const [working, setWorking] = useState(false);
  const files = useAttachments();
  const shop = p.area === "empresa", booked = shop ? [] : v.reservas(p.conta), gone = total - left.length, chosen = booked.filter((m) => picked.includes(m.id) && !m.dentro), { values: rules } = useRules(), locks = !shop && fraudLocks(rules);
  const talk = ["suporte", "lgpd"].includes(p.tipo), value = p.tipo === "valor", card = p.tipo === "carteira";
  const waits = (talk ? p.situacao !== "encerrado" : ["enviado", "atendimento"].includes(p.situacao)) && !done, n = toMoney(credit);
  const doc = { id: p.assunto.includes("endereço") ? "endereco" : p.tipo, name: p.assunto }, sent = [["Tipo", ASKS[p.tipo]], ["Enviado em", when(p.em)]];
  const work = (w, why) => {
    if (talk) return answer(p, c.nome, why, w === "encerrar", files.ready);
    if (value) return answerValue(p, c.nome, w === "sim" ? n : 0, why);
    const no = w !== "sim" && { ...bad, group: w };
    if (card) answerCard(p, c.nome, roles, no, rules); else answerDoc(p, c.nome, no, rules);
  };
  // O alerta já entrou. Só agora caem as reservas marcadas, e a tela mostra as que ficaram.
  const finished = async (w) => { files.sent(); setDone(w); if (w !== "fraude" || !chosen.length) return; setTotal(chosen.length); setWorking(true); setLeft(await cancelBookings(chosen, c)); setWorking(false); };
  const said = [{ de: "voce", texto: p.texto, em: p.em, anexos: p.anexos }, ...p.conversa].filter((m) => m.texto || m.anexos?.length);
  const effect = (w) => {
    if (talk) return null;
    if (w === "fraude") return <Effect lines={[[p.assunto, "Em análise", "Não aceito"], ...(shop ? [] : [["Reservas novas", locks ? "Travadas na conta toda" : "Travadas só onde o documento é pedido"]]), ...(p.troca ? [["O anterior", "Não volta a valer"]] : []), ["Alerta", "Fica aberto até você decidir"]]}><p>{shop ? "A empresa" : "A pessoa"} continua entrando na conta, vendo o saldo e falando com o suporte.</p></Effect>;
    if (w === "envio") return <Effect lines={[[p.assunto, "Em análise", "Não aceito"], [p.troca ? "O anterior" : "Agora", p.troca ? "Volta a valer" : "Precisa mandar de novo"]]} />;
    if (card) return <Effect lines={[["Libera sem curso", roles.map(jobName).join(", ") || "Nenhuma função marcada"]]} />;
    if (!value) return <Effect lines={[["Documento", "Em análise", "Aceito"]]} />;
    if (w === "nao") return <Effect lines={[["Valor da missão", `${brl(p.item.pay)}, sem mudança`]]} />;
    return n > 0 && <Effect lines={[["Valor da missão", brl(p.item.pay), brl(cents(p.item.pay + n))], ["A mais no próximo Pix", brl(n)]]} />;
  };
  const extra = (w, tried) => {
    if (!talk && !value && w !== "sim") return <Refusal group={w} value={bad} onChange={setBad} asked={tried} reservas={shop ? null : booked} picked={picked} onPick={setPicked} />;
    if (w !== "sim") return null;
    if (value) return <Cash label="Quanto pagar a mais" value={credit} onChange={setCredit} error={tried && !(n > 0) && "Digite o valor da diferença, como 18,00."} />;
    return card && <Marks title="Funções que a carteira comprova" error={tried && !roles.length && "Marque pelo menos uma função."}>{asked.map((r) => <Checkbox key={r} checked={roles.includes(r)} onChange={(on) => setRoles((l) => (on ? [...l, r] : l.filter((x) => x !== r)))}>{jobName(r)}</Checkbox>)}</Marks>;
  };
  return (
    <Sheet title={done ? "Pedido" : p.assunto} onClose={onClose}>
      {(close) => done ? <Done title={done === "fraude" ? "Suspeita marcada" : "Resposta enviada"} text={done === "fraude" ? `O alerta está em Contas, na aba Suspeitas.${working ? ` Cancelando ${missions(total)}...` : gone ? ` ${missions(gone)} ${gone === 1 ? "cancelada" : "canceladas"}.` : ""}` : `${c.nome} já pode ler.`} onClose={close}>{left.length > 0 && <Leftover left={left} onLeft={setLeft} />}</Done> : (
        <>
          <Facts items={[["De", c.nome], ["Tipo", ASKS[p.tipo]], ["Troca", p.troca && `Já havia um aprovado em ${when(p.troca.em).toLowerCase()}`], ["Chegou", when(p.em)], ["Situação", ["enviado", "atendimento"].includes(p.situacao) ? "" : ASK_STATE[p.situacao][1]], ["E-mail", c.email], ["Missão", p.item && [jobName(p.item.role), p.item.place].filter(Boolean).join(", ")], ["Valor pago", p.item && brl(p.item.pay)]]} />
          {said.length > 0 && <Conversation visible me="suporte" names={{ voce: c.nome, suporte: "Ponto União" }} messages={said} />}
          {p.resposta && <Effect title="Resposta"><p>{p.resposta}</p></Effect>}
          {!talk && !value && <Button full variant="quiet" onClick={() => setPaper(true)}>{p.troca ? "Comparar com o anterior" : "Ver o documento"}</Button>}
          {waits && <Decide name="answer" options={talk ? TALK : value ? VALUE : PROOF} label="Sua resposta" hint={p.area === "empresa" ? "A empresa vai ler." : "A pessoa vai ler."} files={talk ? files : undefined} need={() => value || talk} button={(w) => (talk ? "Enviar resposta" : w === "fraude" ? `Marcar suspeita${chosen.length ? ` e cancelar ${missions(chosen.length)}` : ""}` : "Responder")} effect={effect} extra={extra}
            ready={(w) => (w === "envio" || w === "fraude" ? reasonReady(w, bad) : w !== "sim" || (value ? n > 0 : !card || roles.length > 0))} run={work} onDone={finished} />}
          {paper && p.troca && <Compare doc={doc} nome={c.nome} dados={sent} antes={{ em: when(p.troca.em).toLowerCase(), dados: [["Tipo", ASKS[p.tipo]], ["Enviado em", when(p.troca.em)]] }} onClose={() => setPaper(false)} />}
          {paper && !p.troca && <Paper doc={doc} nome={c.nome} dados={sent} onClose={() => setPaper(false)} />}
        </>
      )}
    </Sheet>
  );
}
