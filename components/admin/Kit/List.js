"use client";
/** As peças de uma página de lista: abas e filtros, faixa com a soma, busca, linhas em páginas, vazio e barra dos escolhidos. */
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Icon from "@/components/atoms/Icon/Icon";
import Chips from "@/components/molecules/Chips/Chips";
import Paged from "@/components/molecules/Paged/Paged";
import SearchField from "@/components/molecules/Search/Search";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { brl } from "@/lib/themes";
import Art from "./Art";
import styles from "./List.module.css";

const num = (n) => n.toLocaleString("pt-BR");
/** tabs: [[id, nome, quantos?]] (até três; com mais, viram etiquetas). kinds: [[id, nome, quantos]]: filtro vazio some, menos o primeiro e o escolhido. */
export function Filters({ tabs, tab, onTab, kinds = [], kind, onKind }) {
  const seen = kinds.filter(([id, , n], i) => !i || n || id === kind), few = tabs?.length < 4;
  return (
    <div className={styles.tools}>
      {tabs && (few ? <div className={styles.tabs}><Segmented label="Situação" options={tabs.map(([id, name, n]) => ({ id, name: n ? `${name} ${num(n)}` : name }))} value={tab} onChange={onTab} /></div> : <Chips row label="Situação" options={tabs.map(([id, name, n]) => [id, name, n ? num(n) : undefined])} value={tab} onChange={onTab} />)}
      {seen.length > 1 && <Chips row label="Mostrar" options={seen.map(([id, name, n]) => [id, name, n === undefined ? undefined : num(n)])} value={kind} onChange={onKind} />}
    </div>
  );
}
/** O alto da lista: o desenho da página, a soma e a frase ao lado. art: outro desenho de lib/admin/arts.js, para a aba. action: { icon, name, status, onClick }, um botão só. more: o que ocupa a largura toda, embaixo. */
export function Sum({ label, value, art, children, action, more }) {
  const text = typeof value === "number" ? brl(value) : value;
  return (
    <section className={styles.sum} aria-label="Resumo">
      <Art id={art} className={styles.art} />
      <div><p>{label}</p><strong key={text} style={{ "--n": text.length }}>{text}</strong></div>
      {children && <p className={styles.count}>{children}</p>}
      {action && <Button className={styles.save} status={action.status} onClick={action.onClick}><Icon name={action.icon || "download"} size={22} /><span>{action.name}</span></Button>}
      {more}
    </section>
  );
}
/**
 * A lista, com busca e páginas. row(item) devolve <Row />. filters: o retorno de useFilters.
 * pick: { can(item), ids, set(ids) } liga as caixas de escolher. tiles: row devolve <Tile />, e a lista vira cartões.
 */
export function List({ label, search = "Buscar pelo nome", items, filters: f, size = 12, pick, tiles, row }) {
  const can = pick ? items.filter(pick.can) : [], whole = can.length > 0 && can.every((x) => pick.ids.includes(x.id));
  return (
    <section data-guia="lista" className={styles.box} aria-label={label}>
      <SearchField inside label={search} value={f.query} onChange={(q) => { f.search(q); pick?.set([]); }} />
      {can.length > 1 && <div className={styles.all}><Checkbox checked={whole} onChange={() => pick.set(whole ? [] : can.map((x) => x.id))}>{whole ? "Tirar a escolha" : `Escolher os ${num(can.length)}`}</Checkbox></div>}
      <Paged items={items} size={size} label="Páginas da lista" reset={f.key}>{(slice, page) => <ul key={page} className={`${tiles ? styles.tiles : styles.list} ${pick ? styles.pick : ""}`}>{slice.map(row)}</ul>}</Paged>
      {!items.length && <div className={styles.none}><p>Nada com “{f.query.trim()}” aqui.</p><Button variant="secondary" onClick={() => f.search("")}>Limpar busca</Button></div>}
    </section>
  );
}
/**
 * Uma linha. Só name é obrigatório: foto (ou icon, para o que não é pessoa), text, flags [[texto, importante]], mid, when, late, value (número em reais ou texto).
 * badge: o ícone no canto da foto, que diz o tipo. value: também aceita um elemento, com wide.
 * check: { on, label, onChange } mostra a caixa; check: null, um lugar que não dá para escolher. Para o prazo da fila, use waitOf(item), de lib/admin/queues.js.
 */
export function Row({ name, foto, icon, text, flags = [], badge, mid, when, late, value, check, onOpen }) {
  const body = (
    <>
      <span className={styles.face}>{icon ? <span className={styles.icon}><Icon name={icon} size={22} /></span> : <Avatar name={name} src={foto} />}{badge && <span className={styles.badge}><Icon name={badge} size={14} /></span>}</span>
      <span className={styles.who}><strong>{name}</strong>{text && <span>{text}</span>}{flags.map(([t, hot]) => <span key={t} className={hot ? styles.hot : styles.flag}>{t}</span>)}</span>
      {mid && <span className={styles.key}>{mid}</span>}
      {when && <span className={`${styles.when} ${late ? styles.late : ""}`}>{late && <Icon name="bell" size={16} />}{when}</span>}
      {value !== undefined && <b className={String(value).length > 20 ? styles.long : undefined}>{typeof value === "number" ? brl(value) : value}</b>}{onOpen && <Icon name="next" size={20} />}
    </>
  );
  const look = `${styles.line} ${mid ? "" : styles.noMid} ${value === undefined ? styles.noValue : ""}`;
  return (
    <li className={check?.on ? styles.on : ""}>
      {check ? <div className={styles.hit}><Checkbox checked={check.on} onChange={check.onChange}><span className="sr-only">{check.label}</span></Checkbox></div> : check === null && <span className={styles.hit} aria-hidden="true"><Icon name="block" size={22} /></span>}
      {onOpen ? <button type="button" className={look} onClick={onOpen}>{body}</button> : <div className={look}>{body}</div>}
    </li>
  );
}
/** Nada para mostrar. done: a pessoa está em dia (a marca completa); sem done, ainda não há nada. Diga o que vai aparecer aqui. */
export const Blank = ({ done, children, action }) => <div className={styles.empty}><Art className={styles.ghost} /><BrandMark state={done ? "join" : "empty"} /><p>{children}</p>{action && <Button variant="secondary" onClick={action.onClick}>{action.name}</Button>}</div>;
/** Mostre só com escolhidos. Fica à vista enquanto a lista rola. */
export const PickBar = ({ text, value, action, onClick }) => <div className={styles.bar} role="region" aria-label="Escolhidos"><p><span>{text}</span>{value !== undefined && <strong>{brl(value)}</strong>}</p><Button onClick={onClick}>{action}</Button></div>;
