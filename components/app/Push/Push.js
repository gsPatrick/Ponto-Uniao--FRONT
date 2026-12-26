"use client";
/** Avisos no aparelho: o controle em Configurações e o convite, que só aparece quando o aviso já faz falta. */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Switch from "@/components/atoms/Switch/Switch";
import { useShell } from "@/components/app/AppShell/AppShell";
import usePush from "@/hooks/usePush";
import { APPS } from "@/lib/apps";
import { notify } from "@/lib/notify";
import { samplesOf } from "@/lib/push/messages";
import styles from "./Push.module.css";

/** Por que o teste não saiu, pelo código da resposta. */
const FAIL = {
  muitos: "Muitos testes seguidos. Espere um minuto.", limite: "Muitos testes seguidos. Espere um minuto.",
  sumiu: "Este aparelho saiu da lista. Desligue e ligue de novo.", "nao-existe": "Este aparelho ainda não recebe avisos. Desligue e ligue de novo.",
  desligado: "Os avisos no aparelho estão fora do ar. O sino e o e-mail continuam.", "fora-do-ar": "O serviço de avisos do seu aparelho não respondeu. Tente daqui a pouco.",
  "sem-rede": "Sem internet. O teste sai quando ela voltar e você tentar de novo.",
};
const GONE = ["sumiu", "nao-existe"];
const LOOK = 12000; // o teste leva 5 segundos; depois disto, a pergunta faz sentido
/** O teste saiu e nada apareceu: quase sempre é o próprio aparelho segurando. */
const MUTE = "Não chegou? Veja se o Não perturbe ou o modo foco do aparelho está ligado, e se a economia de bateria não segura o aplicativo.";
const RESULT = { ligado: "Avisos ligados neste aparelho.", bloqueado: "O aparelho bloqueou os avisos. Veja como liberar em Configurações.", falhou: "Não deu para ligar agora. Tente de novo.", "desligado-geral": FAIL.desligado };
const BRAVE = "Nas configurações do Brave, em Privacidade e segurança, ligue “Usar os serviços do Google para mensagens push”. Depois, tente de novo.";
/** Onde liberar depois de negar: cada sistema tem o seu caminho. */
function unlock(name) {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return `Abra Ajustes, Notificações, ${name} e ligue “Permitir Notificações”.`;
  if (/Android/.test(ua)) return `Segure o ícone do ${name}, toque em Informações do app, Notificações e permita.`;
  return "Clique no ícone ao lado do endereço, no alto da janela, e permita as notificações.";
}

export function PushCard() {
  const { area } = useShell();
  const { state, busy, check, turnOn, turnOff, test } = usePush(area);
  const [asks, setAsks] = useState(false); // mostra o que fazer se o teste não chegou
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  const [sending, setSending] = useState(false);
  const turn = useRef(0);
  const on = state === "ligado";
  const app = APPS[area];
  const text = busy ? "Ligando. Na primeira vez, pode levar alguns segundos." : {
    instalar: "No iPhone, os avisos só chegam com o aplicativo instalado na tela inicial.",
    sem: "Este navegador não recebe avisos. Tente pelo Chrome, no Android, ou pelo aplicativo instalado, no iPhone.",
    bloqueado: "Os avisos estão bloqueados neste aparelho.",
    ligado: "Chegam mesmo com o aplicativo fechado.",
    brave: `O Brave está segurando os avisos. ${BRAVE}`,
    falhou: "Você ligou os avisos, mas este aparelho não está recebendo agora.",
  }[state] || "Receba na hora, mesmo com o aplicativo fechado.";

  const flip = async (yes) => {
    if (!yes) { await turnOff(); notify("Avisos desligados neste aparelho."); return; }
    const r = await turnOn();
    if (RESULT[r]) notify(RESULT[r]);
  };
  const sample = async () => {
    setSending(true);
    notify("Chega em 5 segundos. Pode fechar o aplicativo para ver.");
    const list = samplesOf(area);
    try { await test(list[turn.current % list.length]); turn.current += 1; clearTimeout(timer.current); timer.current = setTimeout(() => setAsks(true), LOOK); }
    catch (e) { notify(FAIL[e.code] || "O teste não saiu. Confira a internet e tente de novo."); if (GONE.includes(e.code)) check(); if (e.status === 401) window.dispatchEvent(new Event("sessao")); }
    setSending(false);
  };

  return (
    <section className={styles.card} aria-busy={busy || !state}>
      <span className={styles.mark}><BrandMark key={String(on)} state={busy ? "loading" : on ? "join" : "empty"} /></span>
      <div className={styles.what}>
        {["instalar", "sem", "bloqueado"].includes(state)
          ? <p><strong>Avisos neste aparelho</strong>{text}{state === "bloqueado" && ` ${unlock(app.short)}`}</p>
          : <Switch checked={on || busy || state === "falhou"} onChange={flip} label={<><strong>Avisos neste aparelho</strong>{text}</>} />}
      </div>
      {state === "instalar" && <Button as={Link} href={`${app.path}?passos`}>Baixar o aplicativo</Button>}
      {["falhou", "brave"].includes(state) && !busy && <Button variant="secondary" onClick={() => flip(true)}>Tentar de novo</Button>}
      {on && asks && <p className={styles.mute} role="status">{MUTE}</p>}
      {on && <Button variant="quiet" status={sending ? "loading" : "idle"} onClick={sample}><Icon name="bell" />Enviar um teste</Button>}
    </section>
  );
}

const ASK = {
  autonomo: ["Quer ser lembrado das suas missões?", "Avisamos a hora de confirmar e de sair de casa."],
  empresa: ["Quer saber quando a equipe chegar?", "Avisamos chegadas, lugares em aberto e horas para confirmar."],
};
/** Faixa com a nossa pergunta antes da do sistema: quem nega lá não pode mais ser perguntado. */
export function PushInvite({ area }) {
  const { state, busy, turnOn, resting, later } = usePush(area);
  const [gone, setGone] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  if (gone || (!busy && ((state !== "perguntar" && state !== "brave") || resting))) return null;
  const yes = async () => { const r = await turnOn(); if (RESULT[r]) notify(RESULT[r]); if (r === "perguntar") { later(); setGone(true); } };
  const [title, text] = state === "brave" ? ["O Brave está segurando os avisos", BRAVE] : ASK[area];
  return (
    <aside className={styles.invite} aria-label="Ativar avisos">
      <span className={styles.bell} aria-hidden="true"><Icon name="bell" size={26} /></span>
      <p><strong>{busy ? "Ligando os avisos" : title}</strong><span className={busy || state === "brave" ? "" : styles.why}>{busy ? "Na primeira vez, pode levar alguns segundos." : text}</span></p>
      <div className={styles.acts}>
        <button type="button" disabled={busy} onClick={() => { later(); setGone(true); }}>Agora não</button>
        <Button status={busy ? "loading" : "idle"} onClick={yes}>{state === "brave" ? "Tentar de novo" : "Ativar avisos"}</Button>
      </div>
    </aside>
  );
}
