"use client";
/**
 * Door: os termos inteiros na entrada, antes de qualquer botão. Só ler e responder: não baixa e não fecha com Esc.
 * app: a porta do aplicativo ("autonomo", "empresa"). Na entrada do site, vêm os textos das duas áreas.
 */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import contaPropria from "@/lib/legal/contaPropria";
import { acceptedHere, acceptHere } from "@/lib/legal/door";
import { LEGAL_DATE, LEGAL_VERSION, legalFor } from "@/lib/legal/meta";
import privacidade from "@/lib/legal/privacidade";
import termos from "@/lib/legal/termos";
import { useLive } from "@/lib/regras-agora";
import { SITE } from "@/lib/siteTexts";
import { useConfig } from "@/services/config";
import styles from "./Terms.module.css";
import door from "./Door.module.css";

const DOCS = { "/termos": termos, "/privacidade": privacidade, "/conta-propria": contaPropria };
const rich = (text) => text.split(/\[\[(.+?)\]\]/).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));

export default function Door({ app, onLeave }) {
  useLive();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(!acceptedHere()); }, []);
  return open && <Asking app={app} onLeave={onLeave} onAccept={() => { acceptHere(); setOpen(false); }} />;
}

function Asking({ app, onAccept, onLeave }) {
  const { legal } = useConfig();
  const [no, setNo] = useState(false);
  const ref = useRef(null), title = useRef(null);
  const show = () => { if (ref.current && !ref.current.open) ref.current.showModal(); };
  useEffect(() => { const el = ref.current; show(); return () => el.close(); }, []);
  useEffect(() => { title.current.focus(); }, [no]);
  return (
    <dialog ref={ref} className={`${styles.root} ${door.root}`} aria-labelledby="termos-na-porta" onCancel={(e) => e.preventDefault()} onClose={show}>
      <div className={styles.body}>
        <header className={styles.head}>
          <BrandMark state={no ? "empty" : "join"} />
          <div>
            <h2 ref={title} id="termos-na-porta" tabIndex={-1}>{no ? "Sem aceitar, não dá para entrar" : "Antes de entrar"}</h2>
            <p>{no ? "Nada foi criado nem guardado." : "Leia e aceite para continuar."}</p>
          </div>
        </header>
        {no ? (
          <div key="nao" className={styles.side}>
            <div className={styles.main}><p>Os termos dizem como as missões, os pagamentos e os seus dados funcionam aqui. Você pode ler com calma e voltar quando quiser.</p></div>
            <div className={styles.acts}>
              <Button full onClick={() => setNo(false)}>Voltar aos termos</Button>
              {onLeave && <Button full variant="quiet" href="/" onClick={onLeave}>Ir para o site</Button>}
            </div>
          </div>
        ) : (
          <div key="ler" className={styles.side}>
            <div className={`${styles.main} ${door.text}`} role="region" aria-label="Texto dos termos" tabIndex={0}>
              <p className={styles.soft}>{legal.minuta && `${SITE.legais.minuta} `}Versão {LEGAL_VERSION}, de {LEGAL_DATE}.</p>
              {legalFor(app).map(({ href, name }) => { const doc = DOCS[href]; return (
                <article key={href}>
                  <h3>{name}</h3>
                  <ul className={styles.changes}>{doc.summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  {doc.sections.map((s) => (
                    <section key={s.id}>
                      <h4>{s.title}</h4>
                      {s.body.map((b, i) => (Array.isArray(b) ? <ul key={i}>{b.map((t, k) => <li key={k}>{rich(t)}</li>)}</ul> : <p key={i}>{rich(b)}</p>))}
                    </section>
                  ))}
                </article>
              ); })}
            </div>
            <div className={`${styles.acts} ${door.acts}`}>
              <Button full onClick={onAccept}>Li e aceito</Button>
              <Button full variant="quiet" onClick={() => setNo(true)}>Recusar</Button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
