"use client";
/**
 * Um texto legal aberto para mudar: abertura, resumo e tópicos. Dá para pôr, tirar, trocar o nome e mudar a ordem.
 * Aqui só muda o conteúdo: a página desenha qualquer quantidade de tópicos do mesmo jeito.
 *   saved: o texto que está valendo, para devolver o dado do sistema apagado sem querer.
 */
import { useEffect, useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { Items, Phrase } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import { LEGAL_MAX, bodyOf, linesOf, newId } from "@/lib/admin/content";
import { keysIn, textProblem, withExamples } from "@/lib/admin/textCheck";
import styles from "./System.module.css";

const plain = (texts) => texts.map((text) => ({ text, item: false }));
const keysOf = (lines) => [...new Set(lines.flatMap((l) => keysIn(l.text)))];
const cut = (t) => (t.length > 90 ? `${t.slice(0, 88).trim()}…` : t);

/** As frases de um tópico. lists: deixa escolher entre parágrafo e item de lista. */
function Lines({ lines, keys, live, extra, lists, max, onChange }) {
  const [gone, setGone] = useState(null), rules = { max: 3000, keys, ...extra };
  const put = (next) => { setGone(null); onChange(next); }, change = (i, patch) => put(lines.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  const move = (i, by) => { const next = [...lines], [l] = next.splice(i, 1); next.splice(i + by, 0, l); put(next); };
  const add = (item) => put([...lines, { uid: crypto.randomUUID(), text: "", item }]);
  return (
    <>
      <ol className={styles.lines}>{lines.map((l, i) => (
        <li key={l.uid} className={l.item ? styles.bullet : ""}>
          <Phrase label={`Frase ${i + 1}`} value={l.text} rules={rules} live={live} onChange={(text) => change(i, { text })} />
          <div className={styles.tools}>
            <button type="button" aria-label={`Subir frase ${i + 1}`} disabled={!i} onClick={() => move(i, -1)}><Icon name="up" size={20} /></button>
            <button type="button" aria-label={`Descer frase ${i + 1}`} disabled={i === lines.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={20} /></button>
            {lists && <button type="button" className={styles.kind} aria-pressed={l.item} aria-label={`Frase ${i + 1} em lista`} onClick={() => change(i, { item: !l.item })}><Icon name="list" size={20} />Em lista</button>}
            <button type="button" className={styles.away} aria-label={`Tirar frase ${i + 1}`} disabled={lines.length < 2} onClick={() => { onChange(lines.filter((_, k) => k !== i)); setGone(lines); }}><Icon name="close" size={20} /></button>
          </div>
        </li>
      ))}</ol>
      {gone && <p className={styles.gone} role="status">Frase tirada. <button type="button" onClick={() => put(gone)}>Pôr de volta</button></p>}
      {lines.length < max && <div className={styles.adds}><Button variant="secondary" onClick={() => add(false)}><Icon name="plus" />{lists ? "Pôr um parágrafo" : "Pôr mais uma frase"}</Button>{lists && <Button variant="secondary" onClick={() => add(true)}><Icon name="plus" />Pôr um item de lista</Button>}</div>}
    </>
  );
}
/** Um tópico, ou o resumo (sem nome). fresh: ainda não entrou no texto. */
function Topic({ first, was, fresh, summary, live, extra, onChange, onBack }) {
  const [title, setTitle] = useState(first.title), [lines, setLines] = useState(() => first.lines.map((l) => ({ ...l, uid: crypto.randomUUID() })));
  const [keys] = useState(() => keysOf([...first.lines, ...was])), rules = { max: 3000, keys, ...extra };
  const name = summary ? "" : textProblem(title, { max: 100, ...extra }), wrong = name || lines.map((l) => textProblem(l.text, rules)).find(Boolean);
  const put = (t, l) => { setTitle(t); setLines(l); if (!fresh) onChange({ title: t, lines: l }); };
  return (
    <>
      {!summary && <TextField label="Nome do tópico" value={title} maxLength={100} state={title && name ? "error" : "idle"} error={name} hint="Aparece no texto e no índice da página." onChange={(e) => put(e.target.value, lines)} />}
      <Lines lines={lines} keys={keys} live={live} extra={extra} lists={!summary} max={summary ? LEGAL_MAX.summary : LEGAL_MAX.body} onChange={(l) => put(title, l)} />
      <div className={styles.fields}>
        <Button full disabled={!!wrong} className={wrong ? kit.stop : ""} onClick={() => { if (fresh) onChange({ title: title.trim(), lines }); onBack(); }}>{fresh ? "Pôr no texto" : "Pronto"}</Button>
        {fresh && <Button full variant="secondary" onClick={onBack}>Voltar</Button>}
      </div>
    </>
  );
}
export default function LegalSheet({ name, doc, saved, edited, live, extra, onChange, onUndo, onClose }) {
  const [at, setAt] = useState(null), [gone, setGone] = useState(null), top = useRef(null), moved = useRef(false);
  const topic = doc.sections.find((s) => s.id === at), sections = (l) => { setGone(null); onChange({ ...doc, sections: l }); };
  useEffect(() => { if (moved.current) top.current?.scrollIntoView({ block: "start" }); moved.current = true; }, [at]);
  const back = () => setAt(null), common = { live, extra, onBack: back };
  const title = at === "+novo" ? "Tópico novo" : at === "+resumo" ? "Resumo" : topic ? "Mudar o tópico" : name;
  return (
    <Sheet title={title} wide onClose={onClose}>{(close) => (
      <div ref={top} className={styles.law}>
        {at === "+resumo" ? <Topic key={at} summary first={{ title: "", lines: plain(doc.summary) }} was={plain(saved.summary)} {...common} onChange={({ lines }) => onChange({ ...doc, summary: lines.map((l) => l.text) })} />
          : at === "+novo" ? <Topic key={at} fresh first={{ title: "", lines: [{ text: "", item: false }] }} was={[]} {...common} onChange={({ title: t, lines }) => sections([...doc.sections, { id: newId(doc.sections, t), title: t, body: bodyOf(lines) }])} />
          : topic ? <Topic key={at} first={{ title: topic.title, lines: linesOf(topic.body) }} was={linesOf(saved.sections.find((s) => s.id === at)?.body ?? [])} {...common} onChange={({ title: t, lines }) => sections(doc.sections.map((s) => (s.id === at ? { ...s, title: t, body: bodyOf(lines) } : s)))} />
          : (
            <>
              <p className={styles.say}>Toque no que quer mudar. O desenho da página continua o mesmo. As partes coloridas o sistema preenche; onde está escrito “Falta preencher”, ainda falta a informação.</p>
              <div className={styles.legal}><h3>Abertura</h3><Phrase label="Abertura" value={doc.lead} rules={{ max: 3000, keys: keysIn(saved.lead), ...extra }} live={live} onChange={(lead) => onChange({ ...doc, lead })} /></div>
              <div className={styles.legal}><h3>Resumo</h3><button type="button" className={styles.door} onClick={() => setAt("+resumo")}><span>{doc.summary.length === 1 ? "1 frase" : `${doc.summary.length} frases`}<small>{cut(withExamples(doc.summary[0], live))}</small></span><Icon name="next" size={20} /></button></div>
              <div className={styles.legal}><h3>Tópicos</h3>
                <Items label="Tópicos" add="Pôr um tópico" items={doc.sections.map((s) => ({ id: s.id, name: s.title || "Sem nome", text: cut(withExamples(linesOf(s.body)[0]?.text ?? "", live)) }))}
                  onChange={(next) => sections(next.map((n) => doc.sections.find((s) => s.id === n.id)))} onOpen={setAt} onAdd={doc.sections.length < LEGAL_MAX.sections ? () => setAt("+novo") : undefined}
                  onRemove={(id) => { const was = doc.sections; sections(was.filter((s) => s.id !== id)); setGone({ was, name: was.find((s) => s.id === id).title }); }} />
                {gone && <p className={styles.gone} role="status">“{gone.name}” saiu do texto. <button type="button" onClick={() => sections(gone.was)}>Pôr de volta</button></p>}
              </div>
              {edited && <button type="button" className={styles.link} onClick={() => { setGone(null); onUndo(); }}>Voltar tudo ao que era antes</button>}
              <Button full onClick={close}>Pronto</Button>
            </>
          )}
      </div>
    )}</Sheet>
  );
}
