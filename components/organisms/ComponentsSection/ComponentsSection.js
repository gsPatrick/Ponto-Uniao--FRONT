"use client";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Counter from "@/components/atoms/Counter/Counter";
import Switch from "@/components/atoms/Switch/Switch";
import BottomNav from "@/components/molecules/BottomNav/BottomNav";
import MissionCard from "@/components/molecules/MissionCard/MissionCard";
import Review from "@/components/molecules/Review/Review";
import Segmented from "@/components/molecules/Segmented/Segmented";
import SlideToReserve from "@/components/molecules/SlideToReserve/SlideToReserve";
import TextField from "@/components/molecules/TextField/TextField";
import Vacancies from "@/components/molecules/Vacancies/Vacancies";
import styles from "./ComponentsSection.module.css";

const MISSION = { role: "Reposição de gôndola", place: "Mercado Exemplo", when: "Hoje, 14h às 18h", distance: "2,4 km de você", pay: 72 };
const SHIFTS = [{ id: "manha", name: "Manhã" }, { id: "tarde", name: "Tarde" }, { id: "noite", name: "Noite" }];
const TOTAL = 5;

function Cell({ title, note, wide, children }) {
  return (
    <div className={`${styles.cell} ${wide ? styles.wide : ""}`}>
      <div><h3 className={styles.name}>{title}</h3><p className={styles.note}>{note}</p></div>
      <div className={styles.demo}>{children}</div>
    </div>
  );
}

export default function ComponentsSection() {
  const [status, setStatus] = useState("idle");
  const [reserved, setReserved] = useState(false);
  const [round, setRound] = useState(0);
  const [shift, setShift] = useState("tarde");
  const [alerts, setAlerts] = useState(true);
  const [email, setEmail] = useState("");
  const [check, setCheck] = useState("idle");
  const [tab, setTab] = useState("missoes");
  const [balance, setBalance] = useState(86.5);
  const [filled, setFilled] = useState(2);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const publish = () => {
    setStatus("loading");
    timers.current.push(setTimeout(() => setStatus("done"), 1700), setTimeout(() => setStatus("idle"), 3900));
  };
  const validate = () => setCheck(email === "" ? "idle" : /^\S+@\S+\.\S+$/.test(email) ? "ok" : "error");

  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>Componentes</h2>
      <p className={styles.lead}>Todos funcionam. Toque, arraste e preencha. Os valores são de exemplo.</p>
      <div className={styles.grid}>
        <Cell wide title="Reservar" note="Arrastar evita reserva sem querer. O cartão muda junto quando o ponto encaixa.">
          <div className={styles.reserve}>
            <MissionCard mission={MISSION} status={reserved ? "Reservada para você" : null} />
            <SlideToReserve key={round} onComplete={() => setReserved(true)} />
            <button type="button" className={styles.link} style={{ visibility: reserved ? "visible" : "hidden" }}
              onClick={() => { setReserved(false); setRound((r) => r + 1); }}>Testar de novo</button>
          </div>
        </Cell>
        <Cell title="Botões" note="O principal mostra espera e sucesso sem mudar de tamanho.">
          <Button full status={status} doneLabel="Publicada" onClick={publish}>Publicar missão</Button>
          <Button full variant="secondary">Ver detalhes</Button>
          <Button full variant="quiet">Agora não</Button>
        </Cell>
        <Cell title="Lugares" note="Cada U é um lugar. O ponto cai quando alguém aceita.">
          <Vacancies total={TOTAL} filled={filled} />
          <p aria-hidden="true">{filled} de {TOTAL} preenchidos</p>
          <Button full variant="quiet" onClick={() => setFilled((f) => (f === TOTAL ? 0 : f + 1))}>
            {filled === TOTAL ? "Esvaziar" : "Alguém aceitou"}
          </Button>
        </Cell>
        <Cell title="Saldo" note="O número corre até o novo valor.">
          <p className={styles.balance}><Counter value={balance} /></p>
          <Button full variant="quiet" onClick={() => setBalance((b) => (b > 400 ? 86.5 : b + 72))}>
            {balance > 400 ? "Voltar ao início" : "Concluir missão"}
          </Button>
        </Cell>
        <Cell title="Escolhas" note="O fundo desliza até a opção; a chave é o próprio ponto.">
          <Segmented label="Período" options={SHIFTS} value={shift} onChange={setShift} />
          <Switch label="Avisar sobre missões perto" checked={alerts} onChange={setAlerts} />
        </Cell>
        <Cell title="Campo" note="Confere ao sair do campo. O erro diz como corrigir.">
          <TextField label="E-mail" type="email" autoComplete="off" value={email} state={check} hint="Usamos para enviar seus recibos."
            error="Falta algo no e-mail. Exemplo: nome@email.com" onChange={(e) => { setEmail(e.target.value); setCheck("idle"); }} onBlur={validate} />
        </Cell>
        <Cell title="Avaliação" note="Estrelas e comentário, sempre juntos.">
          <Review label="Como foi a missão?" ideas={["Tudo organizado."]} onSend={() => {}} />
        </Cell>
        <Cell title="Menu do app" note="O ponto salta para o item. O nome está sempre visível.">
          <div className={styles.nav}><BottomNav value={tab} onChange={setTab} /></div>
        </Cell>
      </div>
    </section>
  );
}
