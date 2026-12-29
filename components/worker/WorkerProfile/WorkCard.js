"use client";
/**
 * Carteira de trabalho digital: quem já trabalhou na função envia o PDF e não precisa do curso. É opcional.
 * carteira: null, ou { situacao: "analise" | "aceita" | "recusada", funcoes, aceitas, motivo, enviada, ate, liberadas, voltou, suporte }
 * voltou: a nova foi recusada, e a aceita antes continua valendo. suporte: em vez de enviar de novo, a pessoa fala com a equipe.
 */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Problem from "@/components/app/Problem/Problem";
import FilePick from "@/components/molecules/FilePick/FilePick";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAction from "@/hooks/useAction";
import { upTo } from "@/lib/file";
import { role, sentence, shortDate } from "@/lib/missions";
import { PROOF_DAYS } from "@/lib/rules";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { takesCard } from "@/lib/training";
import { configNow } from "@/services/config";
import { sendWorkCard } from "@/services/profile";
import { openRoles } from "./sealData";
import styles from "./WorkCard.module.css";

const PDF = "application/pdf";
const names = (ids) => new Intl.ListFormat("pt-BR").format(ids.map((id) => role(id).name));
const SAY = {
  analise: (c) => ["Carteira em análise", `Para liberar ${names(c.funcoes)}. A resposta sai até ${shortDate(c.ate)}.`],
  aceita: (c) => ["Carteira aceita", `Liberou ${names(c.aceitas)}, sem precisar do curso.${c.motivo ? ` ${sentence(c.motivo)}` : ""}`],
  recusada: (c) => (c.voltou ? ["O arquivo novo não foi aceito", `${sentence(c.motivo)} A carteira de antes voltou a valer para ${names(c.liberadas)}.`] : ["Carteira não aceita", c.motivo]),
};
/** Funções que ainda faltam. As que exigem curso vêm primeiro. */
const missing = (trainings) => openRoles().filter((r) => !trainings.includes(r.id) && takesCard(configNow().apoio.cursos.find((c) => c.id === r.id))).sort((a, b) => !!b.training - !!a.training);

export default function WorkCard({ card, trainings, onOpen }) {
  const left = missing(trainings).length > 0;
  if (!card && !left) return null;
  const [title, text] = card ? (SAY[card.situacao] ?? SAY.analise)(card) : ["Já trabalhou na função?", "Envie a sua carteira de trabalho digital em PDF. Se ela comprovar a experiência, a função abre sem o curso."];
  return (
    <section className={styles.card}>
      <BrandMark key={card?.situacao} state={card?.situacao === "aceita" ? "join" : card?.situacao === "analise" ? "loading" : "empty"} />
      <div><h2>{title}</h2><p>{text}</p></div>
      {card?.suporte && <Button as={Link} variant="secondary" href="/autonomo/configuracoes?topico=ajuda">Falar com o suporte</Button>}
      {!card?.suporte && (left || card?.liberadas.length > 0) && card?.situacao !== "analise" && <Button variant="secondary" onClick={onOpen}>{card?.situacao === "aceita" ? "Trocar carteira" : card ? "Enviar de novo" : "Enviar carteira"}</Button>}
    </section>
  );
}

export function WorkCardSheet({ trainings, open = [], onClose }) {
  const [old] = useState(open); // o que a carteira de hoje libera: vai junto na troca
  const [options] = useState(() => missing(trainings));
  const [roles, setRoles] = useState([]);
  const [file, setFile] = useState(null);
  const [wrong, setWrong] = useState("");
  const [tried, setTried] = useState(false);
  const { run, status, problem, clear } = useAction();
  const pick = (f) => {
    clear();
    const ok = f.file.type === PDF;
    setWrong(ok ? "" : "Aqui precisa ser o PDF, não uma foto.");
    setFile(ok ? f : null);
  };
  const send = async (close) => {
    setTried(true);
    if (!(roles.length || old.length) || !file) return;
    if (!(await run(() => act("sendWorkCard", sendWorkCard, { funcoes: [...old, ...roles], arquivo: file.file })))) return;
    notify("Carteira enviada. Agora ela está em análise.");
    close();
  };
  return (
    <Sheet title="Carteira de trabalho" onClose={onClose}>
      {(close) => (
        <>
          <p>É opcional. Baixe o PDF no aplicativo Carteira de Trabalho Digital, do governo, e envie aqui.</p>
          {old.length > 0 && <p className={styles.warn}><strong>Antes de trocar</strong>{names(old)} {old.length > 1 ? "ficam fechadas" : "fica fechada"} para novas reservas até a resposta. O que você já reservou continua valendo.</p>}
          {options.length > 0 && <fieldset className={styles.roles}>
            <legend>{old.length ? "Quer incluir mais alguma função?" : "Em quais funções você já trabalhou?"}</legend>
            {options.map((r) => <Checkbox key={r.id} checked={roles.includes(r.id)} onChange={(on) => setRoles(on ? [...roles, r.id] : roles.filter((x) => x !== r.id))}>{r.name}</Checkbox>)}
            {tried && !roles.length && !old.length && <p role="alert" className={styles.error}>Escolha pelo menos uma função.</p>}
          </fieldset>}
          <FilePick label="Carteira de trabalho" accept={PDF} hint={`Só PDF, de ${upTo()}.`} value={file} onPick={pick} missing={tried} fault={wrong} busy={status === "loading"} />
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full status={status} onClick={() => send(close)}>Enviar para análise</Button>
          <p className={styles.note}>A resposta sai em até {PROOF_DAYS * 24} horas úteis. Só a nossa equipe vê o arquivo.</p>
        </>
      )}
    </Sheet>
  );
}
