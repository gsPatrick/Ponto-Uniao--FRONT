"use client";
/**
 * Ajustes de regra e de lista, sem código e quase sem digitar.
 *   <Setting name="Taxa da empresa" text="Quanto a empresa paga a mais por missão." example={<>Uma missão de R$ 100,00 custa <b>R$ 110,00</b>.</>}>
 *     <Amount label="Taxa da empresa" value={v} unit="%" min={0} max={50} onChange={setV} />
 *   </Setting>
 */
import { useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Select from "@/components/atoms/Select/Select";
import track from "@/components/atoms/Switch/Switch.module.css";
import Chips from "@/components/molecules/Chips/Chips";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { WEEK, clampTo, readNumber, stepTo, unitText } from "@/lib/admin/units";
import { Part } from "./Detail";
import Decide from "./Decide";
import styles from "./Adjust.module.css";

/** A linha: nome comum, o que muda na prática, o controle e a frase viva. was: "10%", o valor de antes, quando mudou e ainda não salvou. wide: controle na linha de baixo. */
export function Setting({ name, text, example, note, was, onUndo, wide, children }) {
  return (
    <div className={`${styles.setting} ${wide ? styles.wide : ""}`} role="group" aria-label={name}>
      <div className={styles.text}><h3>{name}</h3>{text && <p>{text}</p>}</div>
      <div className={styles.control}>{children}</div>
      {example && <p className={styles.example} aria-live="polite">{example}</p>}
      {note && <p className={styles.same}>{note}</p>}
      {was !== undefined && <p className={styles.was}>Antes: {was}. <button type="button" onClick={onUndo}>Voltar ao que era antes</button></p>}
    </div>
  );
}
export const Toggle = ({ label, value, onChange }) => <button type="button" role="switch" aria-checked={value} aria-label={label} className={styles.toggle} onClick={() => onChange(!value)}><span className={styles.state}>{value ? "Ligado" : "Desligado"}</span><span className={`${track.track} ${value ? track.on : ""}`}><span className={track.dot} /></span></button>;
/** Menos e mais com a unidade; segurar anda rápido. Tocar no número deixa digitar o valor exato. zero: o que dizer quando 0 desliga a regra. */
export function Amount({ label, value, unit, min = 0, max = Infinity, step = 1, zero, onChange }) {
  const [typing, setTyping] = useState(null), hold = useRef(0), fired = useRef(false), latest = useRef(value);
  latest.current = value;
  const say = value === 0 && zero ? zero : unitText(value, unit);
  const move = (side) => { latest.current = stepTo(latest.current, side, unit, { min, max, step }); onChange(latest.current); };
  const stop = () => clearTimeout(hold.current);
  const press = (side) => ({
    onClick: () => { if (!fired.current) move(side); fired.current = false; }, onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop, onContextMenu: (e) => e.preventDefault(),
    onPointerDown: () => { stop(); fired.current = false; const again = () => { fired.current = true; move(side); hold.current = setTimeout(again, 90); }; hold.current = setTimeout(again, 480); },
  });
  const typed = typing === null ? null : readNumber(typing), wrong = !!typing && (typed === null || typed < min || typed > max);
  const close = () => { if (typed !== null && !wrong) onChange(clampTo(typed, { min, max, step: unit === "R$" ? 0.01 : step })); setTyping(null); };
  return (
    <div className={styles.amount}>
      <div className={styles.box}>
        <button type="button" aria-label={`Diminuir: ${label}`} disabled={value <= min} {...press(-1)}><Icon name="minus" /></button>
        {typing === null ? <button type="button" className={styles.value} aria-label={`${label}: ${say}. Tocar para digitar`} onClick={() => setTyping(String(value).replace(".", ","))}><span key={say}>{say}</span></button>
          : <input autoFocus inputMode="decimal" aria-label={label} aria-invalid={wrong} value={typing} onFocus={(e) => e.target.select()} onChange={(e) => setTyping(e.target.value)} onBlur={close} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); close(); } if (e.key === "Escape") { e.preventDefault(); setTyping(null); } }} />}
        <button type="button" aria-label={`Aumentar: ${label}`} disabled={value >= max} {...press(1)}><Icon name="plus" /></button>
      </div>
      {wrong && <p role="alert">{max === Infinity ? `A partir de ${unitText(min, unit)}.` : `Entre ${unitText(min, unit)} e ${unitText(max, unit)}.`}</p>}
    </div>
  );
}
/** options: [[valor, nome]]. Poucas e curtas ficam lado a lado; as outras, em etiquetas. */
export function Choice({ label, options, value, onChange }) {
  const near = options.length < 4 && options.every(([, n]) => n.length < 14);
  return near ? <div className={styles.near}><Segmented label={label} options={options.map(([id, name]) => ({ id, name }))} value={value} onChange={onChange} /></div> : <Chips label={label} options={options} value={value} onChange={onChange} />;
}
export const Weekday = ({ label, value, onChange }) => <div className={styles.week} role="group" aria-label={label}>{WEEK.map(([short, full], i) => <button key={full} type="button" aria-label={full} aria-pressed={i === value} onClick={() => onChange(i)}>{short}</button>)}</div>;
export const Hour = ({ label, value, min = 0, max = 23, onChange }) => <div className={styles.hour}><Select label={label} value={String(value)} onChange={(v) => onChange(Number(v))} options={Array.from({ length: max - min + 1 }, (_, i) => [String(min + i), `${min + i}h`])} /></div>;
/** Lista que a pessoa liga, põe em ordem e aumenta. items: [{ id, name, text, on, fixed }]. Desligar nunca apaga o que já foi usado. onOpen abre um item para editar. onRemove(id): no lugar de ligar e desligar, o item sai. */
export function Items({ label, items, add = "Adicionar", onChange, onAdd, onOpen, onRemove }) {
  const root = useRef(null), [said, setSaid] = useState("");
  const move = (i, by) => {
    const next = [...items], [it] = next.splice(i, 1); next.splice(i + by, 0, it); onChange(next); setSaid(`${it.name} agora é o ${i + by + 1}º`);
    // O foco acompanha o item; na ponta, passa para o outro botão.
    requestAnimationFrame(() => { const line = root.current?.children[i + by], up = line?.querySelector("[data-up]"), down = line?.querySelector("[data-down]"), b = by < 0 ? up : down; (b?.disabled ? (by < 0 ? down : up) : b)?.focus({ preventScroll: true }); });
  };
  return (
    <div className={styles.items} role="group" aria-label={label}>
      <ul ref={root}>{items.map((it, i) => (
        <li key={it.id} className={it.on || it.fixed || onRemove ? "" : styles.idle}>
          <span className={styles.order}><button type="button" data-up="" aria-label={`Subir ${it.name}`} disabled={!i} onClick={() => move(i, -1)}><Icon name="up" /></button><button type="button" data-down="" aria-label={`Descer ${it.name}`} disabled={i === items.length - 1} onClick={() => move(i, 1)}><Icon name="down" /></button></span>
          {onOpen ? <button type="button" className={styles.open} onClick={() => onOpen(it.id)}><strong>{it.name}</strong>{it.text && <span>{it.text}</span>}</button> : <span className={styles.open}><strong>{it.name}</strong>{it.text && <span>{it.text}</span>}</span>}
          {it.fixed ? <small>Sempre ligado</small> : onRemove ? <button type="button" className={styles.out} aria-label={`Tirar ${it.name}`} disabled={items.length < 2} onClick={() => onRemove(it.id)}><Icon name="close" size={20} /></button> : <Toggle label={it.name} value={it.on} onChange={(on) => onChange(items.map((x) => (x.id === it.id ? { ...x, on } : x)))} />}
        </li>
      ))}</ul>
      <p className="sr-only" role="status">{said}</p>
      {onAdd && <Button variant="secondary" onClick={onAdd}><Icon name="plus" />{add}</Button>}
    </div>
  );
}
/**
 * Vários valores de uma vez, do menor para o maior: cada um só anda até o vizinho. each: (i) => o nome de cada um. base: o que o 0 quer dizer; ele fica sempre.
 * exact: a quantidade não muda. Sem isso, dá para tirar e para pôr mais um, até `most`.
 */
export function Values({ label, values, unit, per = 1, min, max, step, rising, exact, most, keep = [], base, each, add = "Pôr mais um", onChange }) {
  const list = values.map((v) => Number((v * per).toFixed(2))), put = (l) => onChange(l.map((v) => v / per)), first = list.filter((v) => keep.includes(v)).length;
  const low = (i) => (rising && i ? list[i - 1] + (unit === "R$" ? 1 : step) : min), high = (i) => (rising && i < list.length - 1 ? list[i + 1] - (unit === "R$" ? 1 : step) : max);
  const last = list.at(-1) ?? min, next = Number(Math.min(max, last + Math.max(step, list.length > 1 ? last - list.at(-2) : last || step)).toFixed(2)), room = !exact && list.length < most && (!rising || next > last);
  return (
    <div className={styles.values}>
      <ul>
        {first > 0 && base && <li className={styles.base}><span>{base}</span><small>Sempre aparece</small></li>}
        {list.map((v, i) => !keep.includes(v) && (
          <li key={i}><span>{each(i)}</span><Amount label={`${label}, ${each(i)}`} value={v} unit={unit} min={low(i)} max={high(i)} step={step} onChange={(n) => put(list.map((x, k) => (k === i ? n : x)))} />
            {!exact && <button type="button" className={styles.out} aria-label={`Tirar ${each(i)}`} disabled={list.length - first < 2 && !first} onClick={() => put(list.filter((_, k) => k !== i))}><Icon name="close" size={20} /></button>}</li>
        ))}
      </ul>
      {room && <Button variant="secondary" onClick={() => put([...list, next])}><Icon name="plus" />{add}</Button>}
    </div>
  );
}
export const REASONS = [["ajuste", "Ajuste do negócio"], ["pedido", "Pedido de cliente"], ["lei", "Orientação do advogado"], ["erro", "Corrigir um engano"]];
/**
 * A barra que aparece quando algo mudou. changes: [{ name, from, to, when }], em palavras prontas.
 * problem: o que está errado, em uma frase; enquanto existir, não dá para salvar.
 * Conferir mostra de, para, a partir de quando e o que não muda; o motivo é por botão. onSave({ id, text, senha }). password: só para o que é do dono.
 */
export function SaveBar({ changes, password, problem,  after = ["Vale a partir de agora, para o que for feito daqui em diante.", "O que já foi combinado continua como estava.", "Fica no histórico, e dá para voltar atrás."], onSave, onUndo }) {
  const [open, setOpen] = useState(null), n = changes.length; // a folha segue com as mudanças até fechar
  return (
    <>
      {n > 0 && <div className={styles.bar} role="region" aria-label="Mudanças para salvar"><p><strong>{n === 1 ? "1 mudança" : `${n} mudanças`}</strong><span role={problem ? "alert" : undefined}>{problem || "Ainda não vale. Confira e salve."}</span></p><div><Button variant="secondary" onClick={onUndo}>Desfazer</Button><Button disabled={!!problem} className={problem ? styles.stop : ""} onClick={() => setOpen(changes)}>Conferir</Button></div></div>}
      {open && <Sheet title="Conferir antes de salvar" onClose={() => setOpen(null)}>{(close) => (
        <Decide ask="Por que mudou?" reasons={REASONS} after={after} password={password} action="Salvar" done="Salvo. Já está valendo." onRun={onSave} onBack={close} onDone={close}>
          <Part title="O que muda"><ul className={styles.changes}>{open.map((c) => <li key={c.id ?? c.name}><strong>{c.name}</strong><span>{c.from}<Icon name="arrow" size={18} /><span className="sr-only"> passa a ser </span><b>{c.to}</b></span>{c.when && <small>{c.when}</small>}</li>)}</ul></Part>
        </Decide>
      )}</Sheet>}
    </>
  );
}
