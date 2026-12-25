"use client";
/** Uma pessoa da equipe: quem é, como está e o que a loja pode responder. */
import Link from "next/link";
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import Stars from "@/components/atoms/Stars/Stars";
import { can, late } from "@/lib/company";
import { photoOf } from "@/lib/faces";
import { cutShort, hoursUntil, spanText } from "@/lib/missions";
import { ME, canUndoAbsent, undoAbsent, when } from "@/services/missions";
import { Denied, Entry, Hours, Inside, Missing, Offered, Told, summary } from "./Panels";
import RatePerson from "./RatePerson";
import useTask from "./useTask";
import { canLetIn, ended, hourAt, noExit } from "./state";
import styles from "./CompanyTeam.module.css";

const STAGE = { loja: "Informou os horários", outro: "Falta responder ao seu horário", revisao: "Em revisão pelo Ponto União" };
const DENIED = { loja: "Não conseguiu entrar", certa: "Entrada negada. Não conta como falta", revisao: "Entrada negada, em revisão" };
const SAYS = { reservada: "Reservou", confirmada: "Confirmou presença", falta: "Falta registrada" };
const EXTRA = { pedida: "Falta responder se fica", aceita: "Aceitou ficar mais", recusada: "Não pode ficar além do horário" };

function says(m, p) {
  if (p.status === "analise") return STAGE[p.issue.stage];
  if (p.status === "barrada") return DENIED[p.denied?.stage] || DENIED.loja;
  if (p.status === "finalizada") return p.hoursOk ? "Horas confirmadas" : cutShort(m, p) ? "Terminou antes do combinado" : "Terminou o trabalho";
  if (p.status === "presente") return noExit(m, p) ? "Sem check-out. Falta a saída" : p.in == null ? "Na loja agora" : `Na loja desde as ${hourAt(p.in)}`;
  return late(m, p) || SAYS[p.status];
}

/** O que a loja pode fazer agora com esta pessoa, se houver algo. */
function taskOf(m, p, may) {
  if (m.canceled) return null;
  if (may("horas")) {
    if (p.status === "analise" && p.issue.stage === "loja") return ["informado", "Conferir", Told];
    if (p.status === "analise" && p.issue.stage === "outro" && p.id !== ME) return ["resposta", "Ver", Offered];
    if (p.status === "barrada" && p.denied?.stage === "loja") return ["negada", "Responder", Denied];
    if (p.status === "finalizada" && !p.hoursOk) return ["horas", "Conferir", Hours];
    if (canLetIn(m, p)) return ["entrada", "Liberar", Entry];
    if (noExit(m, p) || late(m, p)) return ["faltou", "Resolver", Missing];
    if (p.status === "presente" && hoursUntil(m) <= 0) return ["dentro", "Opções", Inside];
  }
  if (may("avaliar") && p.status === "finalizada" && p.hoursOk && !p.rating && !p.gone) return ["nota", "Avaliar", RatePerson];
  return null;
}

/** Quem pede resposta vem primeiro. */
export function rank(m, p) {
  if (p.status === "barrada" && p.denied?.stage === "loja") return 0;
  if (p.status === "analise" && p.issue.stage === "loja") return 1;
  if (late(m, p) || noExit(m, p)) return 2;
  return p.status === "finalizada" && !p.hoursOk ? 3 : 4;
}

export default function Person({ m, p, i, settings, onProfile }) {
  const [open, setOpen] = useState("");
  const undo = useTask();
  const may = (what) => can(settings, what);
  const [id, label, Panel] = taskOf(m, p, may) || [];
  // O painel vale para uma situação só: respondeu, ele fecha sozinho.
  const shown = !!id && open === id;
  const line = summary(m, p);
  const missed = p.status === "falta" && p.was && !m.canceled && may("horas");
  const inTime = missed && canUndoAbsent(p);
  const waiting = ["reservada", "confirmada"].includes(p.status) && !ended(m);
  return (
    <li style={{ "--i": i }}>
      <div className={styles.person}>
        <button type="button" className={styles.who} aria-label={`Ver perfil de ${p.name}`} onClick={() => onProfile(p)}>
          <Avatar name={p.name} src={p.gone ? "" : photoOf(p)} className={styles.face} /><strong>{p.name}</strong>
        </button>
        {id ? <button type="button" className={styles.act} aria-expanded={shown} aria-label={`${shown ? "Fechar" : label}, ${p.name}`} onClick={() => setOpen(shown ? "" : id)}>{shown ? "Fechar" : label}</button>
          : inTime ? <button type="button" className={styles.act} aria-label={`Desfazer falta, ${p.name}`} aria-disabled={undo.on("falta") !== "idle"} onClick={() => undo.go("falta", "Falta desfeita.", "undoAbsent", undoAbsent, m.id, p.id)}>Desfazer</button>
            : missed ? <Link className={styles.act} href="/empresa/configuracoes?topico=ajuda" aria-label={`Falar com o suporte sobre a falta de ${p.name}`}>Suporte</Link>
            : p.hoursOk && <BrandMark state="join" />}
        <div className={styles.how}>
          <p>{says(m, p)}</p>
          {line && <p className={styles.line}>{line}</p>}
          {missed && <p className={styles.soft}>{inTime ? `Foi engano? Dá para desfazer até ${when({ endsAt: p.undoUntil })}.` : `O prazo para desfazer terminou${p.undoUntil ? ` em ${when({ endsAt: p.undoUntil })}` : ""}. Se foi engano, fale com o suporte.`}</p>}
          {waiting && p.late > 0 && <p className={styles.tag}><Icon name="clock" size={16} />Avisou: chega {p.late} min depois</p>}
          {p.extra && p.status === "presente" && !noExit(m, p) && <p className={styles.tag}><Icon name="plus" size={16} />{EXTRA[p.extra.stage]}{p.extra.stage === "aceita" && ` ${spanText(p.extra.hours)}`}</p>}
          {p.byStore && <p className={styles.tag}><Icon name="check" size={16} />Liberado pela loja</p>}
          {p.rating > 0 && <Stars n={p.rating} />}
        </div>
      </div>
      {p.status === "falta" && <div className={styles.fail}>{undo.trouble}</div>}
      {shown && <div className={styles.open}><Panel m={m} p={p} /></div>}
    </li>
  );
}
