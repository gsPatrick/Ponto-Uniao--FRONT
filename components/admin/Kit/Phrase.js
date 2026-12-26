"use client";
/**
 * Uma frase que se troca no lugar: mostra como a pessoa recebe; tocar abre para escrever.
 * O que o sistema preenche é uma etiqueta com nome comum: anda junto com o texto, e o que falta volta por um botão.
 *   <Phrase label="Título" value="Oi, {nome}" rules={{ max: 80, keys: ["nome"], need: ["nome"] }} onChange={setTitulo} />
 * rules: as de textProblem, em lib/admin/textCheck.js. live: { chave: "valor de agora" }. look: classe do texto pronto. as: "título", "botão"... muda só a aparência.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import { DATA_NAMES, filled, keyName, keysIn, textProblem, withExamples } from "@/lib/admin/textCheck";
import styles from "./Phrase.module.css";

const TOKEN = /(\{[a-z_]+\}|\[\[.+?\]\])/, EDGE = "\u200b";
/** "{nome}" → Nome da pessoa; "[[CNPJ]]" → Falta preencher: CNPJ. */
const tagName = (raw) => (raw[0] === "{" ? keyName(raw.slice(1, -1)) : `Falta preencher: ${raw.slice(2, -2)}`);
function tag(raw) {
  const el = document.createElement("span");
  el.contentEditable = "false"; el.dataset.raw = raw; el.className = `${styles.tag} ${raw[0] === "[" ? styles.todo : ""}`; el.textContent = tagName(raw);
  return el;
}
const fill = (box, text) => box.replaceChildren(...text.split(TOKEN).filter(Boolean).flatMap((p) => (TOKEN.test(p) ? [document.createTextNode(EDGE), tag(p), document.createTextNode(EDGE)] : [document.createTextNode(p)])));
const read = (node) => [...node.childNodes].map((n) => (n.nodeType === 3 ? n.nodeValue : n.dataset?.raw ?? (n.nodeName === "BR" ? " " : read(n)))).join("").replaceAll(EDGE, "").replace(/[\u00a0\n]/g, " ");

export default function Phrase({ label, value, rules = {}, live, look = "", caption, onChange }) {
  const [open, setOpen] = useState(false), box = useRef(null), last = useRef(value), door = useRef(null), problem = useMemo(() => textProblem(value, rules), [value, rules]);
  useEffect(() => { if (!open) return; fill(box.current, value); last.current = value; box.current.focus(); const s = getSelection(); s.selectAllChildren(box.current); s.collapseToEnd(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  // Desfeito por fora enquanto está aberta: a caixa acompanha. O que veio daqui não redesenha, para o cursor não pular.
  useEffect(() => { if (open && value !== last.current) { fill(box.current, value); last.current = value; } }, [open, value]);
  const send = () => { const t = read(box.current); last.current = t; onChange(t); };
  const put = (key) => {
    const s = getSelection(), inside = s.rangeCount && box.current.contains(s.anchorNode), r = inside ? s.getRangeAt(0) : document.createRange();
    if (!inside) { r.selectNodeContents(box.current); r.collapse(false); }
    r.deleteContents(); const end = document.createTextNode(` ${EDGE}`); r.insertNode(end); r.insertNode(tag(`{${key}}`)); r.setStartAfter(end); r.collapse(true); s.removeAllRanges(); s.addRange(r); send();
  };
  const close = () => { setOpen(false); requestAnimationFrame(() => door.current?.focus({ preventScroll: true })); };
  const used = keysIn(value), free = (rules.keys ?? []).filter((k) => !used.includes(k)), shown = free.filter((k) => rules.need?.includes(k) || (rules.keys?.length ?? 0) < 8);
  if (!open) return (
    <div className={styles.phrase}>
      {caption && <small>{caption}</small>}
      <button ref={door} type="button" className={`${styles.door} ${look}`} aria-label={`${label}: ${withExamples(value, live) || "vazio"}. Tocar para mudar`} onClick={() => setOpen(true)}>
        <span>{value.trim() ? value.split(TOKEN).map((p, i) => (TOKEN.test(p) ? <mark key={i} className={p[0] === "[" ? styles.todo : ""}>{p[0] === "{" ? filled(live?.[p.slice(1, -1)]) ?? DATA_NAMES[p.slice(1, -1)]?.[1] ?? keyName(p.slice(1, -1)) : tagName(p)}</mark> : p)) : <em>{rules.empty ? "Vazio: não aparece" : "Toque para escrever"}</em>}</span><Icon name="edit" size={18} />
      </button>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
  return (
    <div className={`${styles.phrase} ${styles.on}`}>
      <small>{caption || label}</small>
      <div ref={box} className={styles.box} role="textbox" aria-label={label} aria-invalid={!!problem} contentEditable suppressContentEditableWarning spellCheck onInput={send}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); close(); } if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } }}
        onDrop={(e) => e.preventDefault()} onPaste={(e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain").replace(/\s+/g, " ")); }} />
      {used.length > 0 && <p className={styles.hint}>As partes coloridas o sistema preenche sozinho.</p>}
      {problem && <p role="alert">{problem}</p>}
      <div className={styles.foot}>{shown.map((k) => <button key={k} type="button" className={styles.put} onMouseDown={(e) => e.preventDefault()} onClick={() => put(k)}><Icon name="plus" size={18} />{keyName(k)}</button>)}<button type="button" className={styles.done} onClick={close}>Pronto</button></div>
    </div>
  );
}
