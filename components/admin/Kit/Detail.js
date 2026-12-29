"use client";
/** As peças de dentro da folha: quem é, o valor, o que olhar antes, de onde vem e o que já aconteceu. Use em <Sheet>, de molecules. */
import Avatar from "@/components/atoms/Avatar/Avatar";
import Icon from "@/components/atoms/Icon/Icon";
import { brl } from "@/lib/themes";
import Art from "./Art";
import styles from "./Detail.module.css";

const cash = (v) => (typeof v === "number" ? brl(v) : v);
export const Person = ({ name, foto, text }) => <div className={styles.person}><Avatar name={name} src={foto} /><div><strong>{name}</strong>{text && <span>{text}</span>}</div></div>;
/** art: o desenho ao lado do valor; sem ele, o da página. */
export const Total = ({ label, value, late, art }) => <div className={styles.total}><div><span className={late ? styles.late : ""}>{label}</span><strong>{cash(value)}</strong></div>{typeof art === "object" ? art : <Art id={art} />}</div>;
export const Flags = ({ items }) => items.length > 0 && <ul className={styles.flags}>{items.map((t) => <li key={t}>{t}</li>)}</ul>;
/** Antes de decidir, olhe isto. */
export const Alert = ({ title, children }) => <div className={styles.alert}><h3>{title}</h3>{children}</div>;
/** Contexto que não pede ação. items: [[título, texto]] */
export const About = ({ items }) => items.length > 0 && <div className={styles.about}>{items.map(([t, text]) => <p key={t}><strong>{t}</strong>{text}</p>)}</div>;
export const Part = ({ title, children }) => <section className={styles.part}><h3>{title}</h3>{children}</section>;
export const Soft = ({ children }) => <p className={styles.soft}>{children}</p>;
/** Nome de um lado, valor do outro. items: [{ id, name, text, value, onOpen, face, foto }]. face: true quando é gente. */
export const Names = ({ items }) => <ul className={styles.names}>{items.map((x) => { const body = <>{x.face && <Avatar name={x.name} src={x.foto} />}<span><strong>{x.name}</strong>{x.text}</span>{x.value !== undefined ? <b>{cash(x.value)}</b> : x.act && <b>{x.act}</b>}</>; return <li key={x.id}>{x.onOpen ? <button type="button" onClick={x.onOpen}>{body}</button> : body}</li>; })}</ul>;
/** A conta, linha a linha; a última é o resultado. rows: [[nome, valor, "−" ou "+"]] */
export const MathRows = ({ rows }) => <dl className={styles.math}>{rows.filter(Boolean).map(([name, value, sign]) => <div key={name}><dt>{name}</dt><dd>{sign && `${sign}\u00a0`}{cash(value)}</dd></div>)}</dl>;
/** Os dados do item. rows: [[nome, valor]]; vazio some. */
export const Facts = ({ rows }) => <dl className={styles.facts}>{rows.filter(([, v]) => v || v === 0).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>;
/** O que já aconteceu, do mais novo ao mais antigo. items: [{ id, title, text, when }] */
export const Timeline = ({ items }) => <ol className={styles.time}>{items.map((x) => <li key={x.id}><strong>{x.title}</strong>{x.text && <span>{x.text}</span>}<small>{x.when}</small></li>)}</ol>;
export const Foot = ({ children }) => <div className={styles.foot}>{children}</div>;
/** O que acontece depois. Vem sempre antes do botão que decide. */
export const After = ({ items }) => <div className={styles.after}><h3>O que acontece depois</h3><ul>{items.filter(Boolean).map((t) => <li key={t}><Icon name="check" size={18} /><span>{t.split(/(e-mail)/).map((x, i) => (i % 2 ? <span key={i} className={styles.whole}>{x}</span> : x))}</span></li>)}</ul></div>;
export { styles as detail };
