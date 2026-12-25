"use client";
/** Partes que os dois cadastros usam. p é tudo o que a etapa recebe: d, save, kit, tried... */
import { useEffect, useRef, useState } from "react";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Icon from "@/components/atoms/Icon/Icon";
import TextField from "@/components/molecules/TextField/TextField";
import useCheck from "@/hooks/useCheck";
import { isCep } from "@/lib/validate";
import { findCep } from "@/services/onboarding";
import styles from "./Steps.module.css";

export function Field({ id, d, save, tried, kit, files, setFile, go, sure, setSure, redo, flow, said, sent, ups, pick, fixes, onReview, reviewing, leave, ...rest }) {
  const [touched, setTouched] = useState(false);
  const { label, rule, error, format = (v) => v, size = Infinity, optional, from, ...input } = kit.FIELDS[id];
  const value = kit.valueOf(id, d);
  const ok = kit.okField(id, d);
  const refused = said?.campo === id && said.value === value; // a API recusou este valor
  const state = refused ? "error" : ok ? (value ? "ok" : "idle") : touched || tried || value.length >= size ? "error" : "idle";
  return (
    <TextField tight label={label} name={id} value={value} state={state} error={refused ? said.text : typeof error === "function" ? error(value) : error} {...input} {...rest}
      onChange={(e) => { setTouched(false); save({ [id]: format(e.target.value) }); }} onBlur={() => value && setTouched(true)} />
  );
}
export const Group = ({ title, text, children }) => <section className={styles.group}><h2>{title}</h2>{text && <p className={styles.soft}>{text}</p>}{children}</section>;


/** O CEP completo busca o endereço. Cidade e estado vêm dele e ficam travados; rua e bairro dá para corrigir. */
export function Endereco(p) {
  const { d, save } = p;
  const box = useRef(null);
  const jump = useRef("");
  const full = isCep(d.cep);
  const { status, error, data } = useCheck(d.cep, full && d.cepVisto !== d.cep, findCep);
  const state = !full ? {} : d.cepVisto === d.cep ? { state: "ok" } : status === "error" ? { state: "error", error } : { state: "busy" };
  const latest = useRef(save);
  latest.current = save;
  useEffect(() => {
    if (status !== "ok") return;
    // data null: serviço fora do ar. A pessoa preenche à mão e segue.
    latest.current({ cepVisto: d.cep, cepLido: !!data, ...data });
    if (document.activeElement?.name === "cep") jump.current = data?.rua ? "numero" : "rua";
  }, [status, data, d.cep]);
  // Os campos remontam quando o endereço chega; só depois o foco segue para o que falta.
  useEffect(() => {
    if (!jump.current) return;
    box.current.closest("form").elements[jump.current].focus();
    jump.current = "";
  }, [d.cepVisto]);
  const locked = d.cepLido && d.cepVisto === d.cep;
  const hint = !full ? "O endereço aparece sozinho." : state.state === "busy" ? "Buscando endereço..." : !d.cepLido ? "A busca está fora do ar. Preencha abaixo." : "";
  return (
    <>
      <div ref={box} className={styles.short}><Field id="cep" {...p} hint={hint} {...state} /></div>
      <div key={locked ? d.cep : "manual"} className={locked ? styles.found : styles.stack}>
      <Field id="rua" {...p} />
      <div className={styles.two}><Field id="numero" {...p} /><Field id="complemento" {...p} /></div>
      <Field id="bairro" {...p} />
      <div className={styles.city}><Field id="cidade" {...p} readOnly={locked} /><Field id="uf" {...p} readOnly={locked} /></div>
      </div>
    </>
  );
}

/** Tudo o que foi preenchido, com o que ainda falta em destaque. rows: linhas de cada etapa. */
export function Review({ d, files, sent, ups, go, sure, setSure, tried, kit, flow, rows, sureText }) {
  return (
    <>
      <ul className={styles.review}>
        {flow.steps.slice(0, -1).map((s) => {
          const ok = kit.okStep(s, d, sent);
          const need = kit.filesOf(s, d);
          const have = need.filter((f) => sent[f]);
          const late = need.some((f) => ups[f]?.busy) ? "O arquivo ainda está sendo enviado." : need.some((f) => ups[f]) ? "Um arquivo não foi enviado. Tente de novo." : "Falta um arquivo.";
          return (
            <li key={s.id} className={ok ? "" : styles.miss}>
              <div>
                <h2>{s.name}</h2>
                {ok ? rows[s.id].map((r) => <p key={r}>{r}</p>) : <p>{have.length < need.length ? late : "Falta preencher."}</p>}
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {have.length > 0 && <span className={styles.thumbs}>{have.map((f) => (files[f]?.src ? <img key={f} src={files[f].src} alt="" /> : <i key={f}><Icon name="doc" /></i>))}</span>}
              <button type="button" onClick={() => go(s.id)}>{ok ? "Editar" : "Completar"}<span className="sr-only">, {s.name}</span></button>
            </li>
          );
        })}
      </ul>
      <Checkbox checked={sure} onChange={setSure} error={tried && !sure ? "Marque para enviar." : ""}>{sureText}</Checkbox>
    </>
  );
}
