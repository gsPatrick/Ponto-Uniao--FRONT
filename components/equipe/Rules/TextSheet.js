"use client";
/** Escrever um texto. As chaves disponíveis ficam à mão, com o valor de hoje, e a prévia mostra o que a pessoa vai ler. */
import { useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { Done, Note, Part } from "@/components/equipe/Kit/Kit";
import useAction from "@/hooks/useAction";
import { fillText, fromBox, gapsIn, guess, keysOf, SIZE, toBox, wrongKeys } from "@/lib/equipe/texts";
import { count } from "@/lib/missions";
import { dropQuestion, saveQuestion, saveSection, teamAct } from "@/services/equipe/actions";
import styles from "./Texts.module.css";

export default function TextSheet({ kind, item, now, many, onClose }) {
  const law = kind.law, sum = item.cru.id === "resumo", box = useRef(null), used = useRef(false);
  const [title, setTitle] = useState(law ? item.cru.title : item.cru.q);
  const [body, setBody] = useState(law ? toBox(item.cru.body) : item.cru.a);
  const [asked, setAsked] = useState(false);
  const [sure, setSure] = useState(false);
  const [done, setDone] = useState("");
  const { run, status, problem, clear } = useAction();
  const keys = keysOf(now, kind.company), known = keys.map((k) => k.id);
  const parts = law ? fromBox(body) : [body.trim()].filter(Boolean);
  const bad = wrongKeys([title, body], known), gaps = law ? gapsIn([title, body]).length : 0;
  const long = parts.flat().some((t) => t.length > (law ? SIZE.paragraph : SIZE.a)) || parts.some((p) => Array.isArray(p) && (p.length > SIZE.list || p.some((t) => t.length > SIZE.item)));
  const seen = fillText(parts, now, kind.company), head = fillText(title, now, kind.company);
  const fail = !title.trim() ? `Escreva ${law ? "o título" : "a pergunta"}.` : !parts.length ? `Escreva ${law ? "o texto" : "a resposta"}.` : sum && !(typeof parts[0] === "string" && parts.slice(1).flat().length) ? "Comece com uma frase e depois faça a lista do resumo." : long ? "Há um trecho comprido demais. Divida em partes menores." : "";
  const put = (id) => {
    const el = box.current, [a, b] = used.current ? [el.selectionStart, el.selectionEnd] : [body.length, body.length], gap = !used.current && body && !/\s$/.test(body) ? " " : "";
    used.current = true;
    setBody(`${body.slice(0, a)}${gap}{${id}}${body.slice(b)}`);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + id.length + 2, a + id.length + 2); });
  };
  const fix = (wrong, right) => { const swap = (t) => t.replaceAll(wrong, `{${right}}`); setTitle(swap); setBody(swap); };
  const save = async () => {
    setAsked(true);
    if (bad.length || fail) return;
    if (await run(() => teamAct("saveText", law ? () => saveSection(kind, item.cru.id, { title: title.trim(), body: parts }, known) : () => saveQuestion(kind, item.novo ? null : item.cru, { q: title.trim(), a: body.trim() }, known)))) setDone(law ? "Rascunho guardado" : "Resposta salva");
  };
  const drop = async () => { if (await run(() => teamAct("saveText", dropQuestion, kind, item.cru))) setDone("Pergunta tirada"); };
  return (
    <Sheet title={done ? kind.name : item.novo ? "Nova pergunta" : law ? "Editar parte" : "Editar pergunta"} onClose={onClose}>
      {(close) => done ? <Done title={done} text={law ? "Ninguém vê até você publicar." : "Já vale no site e no aplicativo."} onClose={close} /> : (
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); save(); }}>
          {!sum && <TextField label={law ? "Título" : "Pergunta"} value={title} maxLength={law ? SIZE.title : SIZE.q} autoComplete="off" onChange={(e) => { setTitle(e.target.value); clear(); }} />}
          <label className={styles.box}><span>{law ? "Texto" : "Resposta"}</span>
            {law && <small>Linha vazia separa os parágrafos. Hífen no começo da linha faz uma lista.</small>}
            <textarea ref={box} onFocus={() => { used.current = true; }} rows={law ? 12 : 6} maxLength={law ? undefined : SIZE.a} aria-invalid={bad.length > 0} value={body} onChange={(e) => { setBody(e.target.value); clear(); }} />
          </label>
          {bad.length > 0 && (
            <div className={styles.bad} role="alert">
              {bad.map((k) => { const right = guess(k, known); return <p key={k}><span><b>{k}</b> não existe{right ? ". Você quis dizer " : ". Escolha uma chave da lista ou apague."}{right && <b>{`{${right}}`}</b>}{right && "?"}</span>{right && <button type="button" onClick={() => fix(k, right)}>Trocar</button>}</p>; })}
            </div>
          )}
          <Part title="Como a pessoa vai ler">
            <div className={styles.view}>
              <h4>{head || "Sem título"}</h4>
              {seen.map((p, i) => (Array.isArray(p) ? <ul key={i}>{p.map((t, j) => <li key={j}>{t}</li>)}</ul> : <p key={i}>{p}</p>))}
              {!seen.length && <p>O texto aparece aqui.</p>}
            </div>
            {gaps > 0 && <Note>{count(gaps, "parte entre [[ ]] ainda precisa", "partes entre [[ ]] ainda precisam")} ser preenchida{gaps > 1 ? "s" : ""}. Sem isso, não dá para publicar.</Note>}
          </Part>
          <details className={styles.keys} open={!law}>
            <summary>Valores que mudam com as regras</summary>
            <p>Toque para pôr no texto. Quando a regra mudar, o texto muda junto.</p>
            <ul>{keys.map((k) => <li key={k.id}><button type="button" onClick={() => put(k.id)}><strong>{k.name}</strong><code>{`{${k.id}}`}</code><span>{k.value || "Vazio hoje: a frase não aparece"}</span></button></li>)}</ul>
          </details>
          {asked && fail && <p className={styles.miss} role="alert">{fail}</p>}
          {asked && !fail && bad.length > 0 && <p className={styles.miss} role="alert">Corrija o que está entre chaves para salvar.</p>}
          <Problem problem={problem} onRetry={save} onRefresh={clear} />
          <Button full type="submit" status={status}>{law ? "Guardar rascunho" : "Salvar"}</Button>
          {!law && !item.novo && many > 1 && (sure ? <Button full variant="secondary" onClick={drop}>Confirmar: tirar a pergunta</Button> : <Button full variant="quiet" onClick={() => setSure(true)}>Tirar esta pergunta</Button>)}
        </form>
      )}
    </Sheet>
  );
}
