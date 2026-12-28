"use client";
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { readMail } from "@/services/inbox";
import styles from "./Inbox.module.css";

const DAY = 864e5, hour = (d) => d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
/** "agora", "14:20", "ontem" ou "12/12". */
export function when(at, now = new Date()) {
  const d = new Date(at); if (Number.isNaN(+d)) return "";
  if (now - d < 6e4) return "agora";
  const days = Math.round((new Date(now).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / DAY);
  return days < 1 ? hour(d) : days === 1 ? "ontem" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

/** O código em destaque, para copiar sem abrir a mensagem. */
function Code({ mail }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 2000); return () => clearTimeout(t); }, [copied]);
  const copy = async () => { try { await navigator.clipboard.writeText(mail.code); setCopied(true); } catch {} };
  return (
    <section key={mail.id} className={styles.code} aria-label="Código mais novo">
      <div><p>Seu código</p><strong>{mail.code}</strong><span>Vale até {hour(new Date(mail.until))}</span></div>
      <Button onClick={copy}><span aria-live="polite">{copied ? "Copiado" : "Copiar"}</span></Button>
    </section>
  );
}

/** A mensagem como sai no e-mail. Sem scripts, e os links abrem em outra aba. */
function Letter({ html, title }) {
  const ref = useRef(null), [height, setHeight] = useState(480);
  const fit = () => { const d = ref.current?.contentDocument; if (d?.body) setHeight(Math.max(240, d.body.scrollHeight)); };
  useEffect(() => { window.addEventListener("resize", fit); return () => window.removeEventListener("resize", fit); }, []);
  return <iframe ref={ref} className={styles.letter} title={title} sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" srcDoc={html.replace(/<head([^>]*)>/i, '<head$1><base target="_blank">')} style={{ height }} onLoad={fit} />;
}

export default function InboxBox({ email, messages, lost, onRead }) {
  const [id, setId] = useState(""), [mail, setMail] = useState(null), [error, setError] = useState("");
  const title = useRef(null), last = useRef("");
  const open = async (next) => {
    last.current = next; setId(next); setMail(null); setError("");
    try { const m = await readMail(next); if (last.current !== next) return; setMail(m); onRead(next); title.current?.focus({ preventScroll: true }); } catch (e) { if (last.current === next) setError(e.message); }
  };
  const close = () => { const from = id; last.current = ""; setId(""); setMail(null); setError(""); requestAnimationFrame(() => document.getElementById(`carta-${from}`)?.focus()); };
  const code = messages.find((m) => m.code && m.valid && (!m.until || new Date(m.until) > new Date()));
  return (
    <div className={`${styles.box} ${id ? styles.reading : ""}`}>
      <div className={styles.list}>
        <div className={styles.head}><h1>Caixa de entrada</h1><p>{email}</p></div>
        {code && <Code key={code.id} mail={code} />}
        {lost && <p className={styles.fail} role="status">{lost}</p>}
        {messages.length ? (
          <ul>{messages.map((m) => (
            <li key={m.id}>
              <button type="button" id={`carta-${m.id}`} className={`${styles.row} ${m.read ? "" : styles.fresh}`} aria-current={m.id === id || undefined} onClick={() => open(m.id)}>
                <i aria-hidden="true" />
                <span><strong>{m.subject}</strong><span>{m.preview}</span></span>
                <time dateTime={m.at}>{when(m.at)}</time>
                {!m.read && <span className="sr-only">Não lida</span>}
              </button>
            </li>
          ))}</ul>
        ) : <div className={styles.empty}><BrandMark state="empty" /><h2>Nada por aqui ainda</h2><p>Quando o Ponto União mandar um código ou um aviso, ele aparece sozinho.</p></div>}
      </div>
      <section className={styles.reader} aria-label="Mensagem aberta">
        {id && <button type="button" className={styles.back} onClick={close}><Icon name="back" />Voltar</button>}
        {!id && <div className={styles.empty}><BrandMark /><p>Escolha uma mensagem para ler.</p></div>}
        {id && !mail && !error && <div className={styles.empty}><BrandMark state="loading" title="Abrindo a mensagem" /></div>}
        {error && <div className={styles.empty} role="alert"><BrandMark state="empty" /><p>{error}</p><Button onClick={() => open(id)}>Tentar de novo</Button></div>}
        {mail && <article key={mail.id}><h2 ref={title} tabIndex={-1}>{mail.subject}</h2><p className={styles.from}>Ponto União para {email}, {when(mail.at)}</p>{mail.html ? <Letter html={mail.html} title={mail.subject} /> : <p className={styles.plain}>{mail.text}</p>}</article>}
      </section>
    </div>
  );
}
