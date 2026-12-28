"use client";
/**
 * Inbox: a caixa de entrada provisória, em /caixa-de-entrada.
 *
 * Lugar:   fora das áreas. Quem criou a conta agora, ou está entrando, abre aqui para ver o código.
 * Estados: carregando, desligada (já há servidor de e-mail), porta (e-mail e senha da conta) e aberta.
 * Aviso:   a janela aparece a cada vez que a página abre, e uma faixa fica à vista o tempo todo.
 */
import { useCallback, useEffect, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import ThemeToggle from "@/components/atoms/ThemeToggle/ThemeToggle";
import useTheme from "@/hooks/useTheme";
import { closeInbox, inbox } from "@/services/inbox";
import InboxBox from "./InboxBox";
import InboxDoor from "./InboxDoor";
import InboxNotice from "./InboxNotice";
import styles from "./Inbox.module.css";

const EVERY = 5000;

export default function Inbox() {
  const [theme, setTheme] = useTheme();
  const [state, setState] = useState(null); // null: carregando
  const [lost, setLost] = useState("");
  const [seen, setSeen] = useState(false);
  const look = useCallback(() => inbox().then((r) => { setState(r); setLost(""); }, (e) => setLost(e.message)), []);
  useEffect(() => { look(); }, [look]);
  const inside = !!state?.email;
  // Aberta, procura mensagem nova sozinha: quem pediu um código está esperando.
  useEffect(() => {
    if (!inside) return;
    const t = setInterval(() => { if (!document.hidden) look(); }, EVERY);
    const back = () => { if (!document.hidden) look(); };
    document.addEventListener("visibilitychange", back);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", back); };
  }, [inside, look]);
  const leave = async () => { try { await closeInbox(); setState({ on: true, email: "", messages: [] }); } catch (e) { setLost(e.message); } };
  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <a href="/" className={styles.brand} aria-label="Ponto União, ir ao site"><BrandMark /><span>ponto união</span></a>
        <div className={styles.tools}>
          <ThemeToggle theme={theme} onTheme={setTheme} />
          {inside && <Button variant="quiet" onClick={leave}>Sair</Button>}
        </div>
      </header>
      {state?.on && <p className={styles.strip}><strong>Caixa provisória.</strong> Nada chega ao seu e-mail de verdade por enquanto.</p>}
      <main className={styles.main}>
        {!state && !lost && <div className={styles.center}><BrandMark state="loading" title="Abrindo a caixa de entrada" /></div>}
        {!state && lost && <div className={styles.center} role="alert"><BrandMark state="empty" /><h1>Não deu para abrir</h1><p>{lost}</p><Button onClick={look}>Tentar de novo</Button></div>}
        {state && !state.on && <div className={styles.center}><BrandMark state="join" /><h1>Agora os e-mails chegam de verdade</h1><p>Esta caixa não é mais usada. Procure a mensagem no seu e-mail.</p><Button href="/entrar">Entrar no Ponto União</Button></div>}
        {state?.on && !inside && seen && <InboxDoor onOpen={(r) => setState({ on: true, ...r })} />}
        {inside && <InboxBox email={state.email} messages={state.messages} lost={lost} onRead={(id) => setState((s) => ({ ...s, messages: s.messages.map((m) => (m.id === id ? { ...m, read: true } : m)) }))} />}
      </main>
      {state?.on && !seen && <InboxNotice onClose={() => setSeen(true)} />}
    </div>
  );
}
