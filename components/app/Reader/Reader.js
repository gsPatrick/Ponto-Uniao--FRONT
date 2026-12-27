"use client";
/** Textos legais e dúvidas dentro do aplicativo, sem abrir o site. */
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import QUESTIONS from "@/components/site/SiteFaq/questions";
import contaPropria from "@/lib/legal/contaPropria";
import { LEGAL_DATE, LEGAL_VERSION } from "@/lib/legal/meta";
import privacidade from "@/lib/legal/privacidade";
import termos from "@/lib/legal/termos";
import { SITE } from "@/lib/siteTexts";
import { useConfig } from "@/services/config";
import styles from "./Reader.module.css";

const DOCS = { termos, privacidade, contaPropria };
const rich = (text) => text.split(/\[\[(.+?)\]\]/).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));

export default function Reader({ id, app, onClose }) {
  const doc = DOCS[id];
  const { legal } = useConfig();
  return (
    <Sheet title={doc ? doc.title : "Dúvidas"} onClose={onClose}>
      {(close) => (
        <div className={styles.root}>
          {doc ? (
            <>
              <p className={styles.soft}>{legal.minuta && `${SITE.legais.minuta} `}Versão {LEGAL_VERSION}, de {LEGAL_DATE}.</p>
              <ul className={styles.sum}>{doc.summary.map((s, i) => <li key={i}>{s}</li>)}</ul>
              {doc.sections.map((s) => (
                <section key={s.id}>
                  <h3>{s.title}</h3>
                  {s.body.map((b, i) => (Array.isArray(b) ? <ul key={i}>{b.map((t, k) => <li key={k}>{rich(t)}</li>)}</ul> : <p key={i}>{rich(b)}</p>))}
                </section>
              ))}
            </>
          ) : (QUESTIONS[app === "empresa" ? "empresa" : "trabalhar"] || []).map(({ q, a }) => <section key={q}><h3>{q}</h3><p>{a}</p></section>)}
          <Button full variant="secondary" onClick={close}>Fechar</Button>
        </div>
      )}
    </Sheet>
  );
}
