"use client";
/**
 * Uma recarga pedida, em qualquer situação: para onde pagar, "Já paguei", o comprovante e a resposta da nossa equipe.
 * onAgain: pedir outra com o mesmo valor. O saldo nunca sobe por aqui.
 */
import { useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import bills from "@/components/company/CompanyBills/CompanyBills.module.css";
import PayTo from "@/components/company/PayTo/PayTo";
import FilePick from "@/components/molecules/FilePick/FilePick";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { chargeUntil, dayOf, fit } from "@/lib/bills";
import { actor } from "@/lib/company";
import { shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { PHASES, isOpen, needsProof, phaseOf, proofOf } from "@/lib/topup";
import { act } from "@/services/act";
import { answerTopUp, attachProof, cancelTopUp, informTopUp } from "@/services/billing";
import styles from "./CompanyWallet.module.css";

const day = (at) => shortDate(dayOf(at));
/** O que aconteceu e o que fazer, em cada situação. */
function says(r, phase) {
  if (r.automatica && phase === "aguardando") return ["Pague com o código abaixo.", `${chargeUntil(r)}. O saldo entra sozinho, instantes depois do Pix.`];
  if (r.automatica && phase === "vencida") return ["O código venceu.", "Se você já pagou com ele, não pague de novo: o saldo entra sozinho. Se não pagou, peça outra recarga."];
  const who = r.informadaPor && `${r.informadaPor} avisou em ${day(r.informadaEm)} que já pagou.`;
  return {
    aguardando: ["Pague e avise aqui.", `${r.pedeComprovante === false ? "" : "Depois de pagar, anexe o comprovante do Pix. "}O pedido vale até ${day(r.venceEm)}. O saldo entra depois que a nossa equipe conferir.`],
    conferencia: ["Estamos conferindo.", `${who} Não pague de novo. O saldo entra quando a nossa equipe confirmar.`],
    confirmada: ["Saldo adicionado.", `Confirmada em ${day(r.conferidaEm || r.pagaEm || r.criadaEm)}. Já dá para usar.`],
    diferente: [`Entraram ${brl(r.recebido || 0)}.`, `Você pediu ${brl(r.valor)}, mas este foi o valor que chegou. Se algo estiver errado, fale com o suporte.`],
    recusada: ["Não confirmamos este pagamento.", `${r.motivo} Se você pagou, envie o comprovante e avise de novo.`],
    vencida: ["O prazo passou.", `Este pedido valia até ${day(r.venceEm)}. Se você já pagou, avise. Se não, peça outra recarga.`],
    cancelada: ["Esta recarga foi cancelada.", "Nada foi cobrado. Você pode pedir outra."],
  }[phase];
}

export default function TopUpStatus({ item: r, place, settings, onAgain, onClose }) {
  const { run, status, problem } = useAction();
  const phase = phaseOf(r);
  const [title, text] = says(r, phase);
  const done = ["confirmada", "diferente"].includes(phase);
  const [missed, setMissed] = useState(false), lacks = needsProof(r), pick = useRef(null), team = isOpen(r) && !r.automatica;
  const copy = async () => { try { await navigator.clipboard.writeText(r.codigo); notify("Código copiado."); } catch { notify("Não deu para copiar."); } };
  const inform = async (on) => { if (on && lacks) { setMissed(true); pick.current?.scrollIntoView({ block: "center", behavior: "smooth" }); return; } if (await run(() => act("informTopUp", informTopUp, r.id, on))) notify(on ? "Anotado. Avisamos quando a nossa equipe confirmar." : "Certo. A recarga continua para pagar."); };
  const cancel = async () => { if (await run(() => act("cancelTopUp", cancelTopUp, r.id))) notify("Recarga cancelada."); };
  const attach = async (file) => { if (await run(() => act("attachProof", attachProof, r.id, file))) notify("Comprovante anexado."); };
  const paused = settings.conta === "desativada" || !!settings.encerramentoPedidoEm;
  return (
    <>
      <div className={bills.total}><p className={bills.sum} style={fit(done ? r.recebido || r.valor : r.valor)}>{brl(done ? r.recebido || r.valor : r.valor)}</p><p>{PHASES[phase]}. Para {place}.</p><BrandMark state={done ? "join" : phase === "conferencia" ? "loading" : "empty"} /></div>
      <div className={styles.told} role="status"><h3>{title}</h3><p>{text}</p>{r.por && r.por !== actor(settings).nome && <p className={styles.soft}>Pedida por {r.por}, em {day(r.criadaEm)}.</p>}</div>
      {phase === "aguardando" && (r.automatica ? <div className={bills.code}><code>{r.codigo}</code><Button variant="secondary" full onClick={copy}>Copiar código Pix</Button></div> : <PayTo to={r.pix} />)}
      {team && <div ref={pick} className={styles.proof}><FilePick label="Comprovante do Pix" hint={r.pedeComprovante === false ? "Se quiser, anexe em foto ou PDF." : "Obrigatório. Em foto ou PDF."} fault={missed && lacks ? "Anexe o comprovante para avisar que pagou." : ""} {...proofOf(r)} onPick={attach} /></div>}
      <div className={bills.foot}>
        <Problem problem={problem} onRefresh={onClose} />
        {team && phase !== "conferencia" && <Button full status={status} onClick={() => inform(true)}>{phase === "aguardando" ? "Já paguei" : "Já paguei, conferir"}</Button>}
        {["vencida", "cancelada", "recusada"].includes(phase) && !paused && <Button full variant="secondary" onClick={onAgain}>Pedir outra recarga</Button>}
        {phase === "aguardando" && <button type="button" className={styles.link} onClick={cancel}>Cancelar recarga</button>}
        {phase === "conferencia" && <button type="button" className={styles.link} onClick={() => inform(false)}>Ainda não paguei</button>}
        {done && <Button full onClick={onClose}>Pronto</Button>}
        {!LIVE && phase === "conferencia" && <div className={styles.play}><p>Demonstração: responda no lugar da nossa equipe.</p><div>{[["confirmada", "Confirmar"], ["diferente", "Veio menos"], ["recusada", "Não chegou"]].map(([id, name]) => <button key={id} type="button" onClick={() => answerTopUp(id, r.id)}>{name}</button>)}</div></div>}
        {!LIVE && phase === "aguardando" && <p>Demonstração: nada é cobrado.</p>}
      </div>
    </>
  );
}
