"use client";
/** Os arquivos que a pessoa enviou, grandes e ao lado dos dados. O que é sensível só aparece depois de um toque, e a consulta fica registrada. */
import { useMemo, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import samples, { field, head, page } from "@/lib/samples";
import { act } from "@/services/act";
import { renewFiles } from "@/services/admin/cadastros";
import { RealFrame } from "./RealFile";
import styles from "./People.module.css";

/** Demonstração: o desenho no lugar do arquivo. Com a API, o endereço vem de `arquivo.endereco`. */
function pagesOf(doc, nome, rows = []) {
  if (doc === "frente" || doc === "verso") return [samples({ id: "identidade" }, nome)[doc === "frente" ? 0 : 1]];
  if (["identidade", "responsavel"].includes(doc)) return samples({ id: "identidade" }, nome);
  if (doc === "selfie" || doc === "endereco") return samples({ id: doc }, nome);
  const title = { carteira: "Carteira de exemplo", alimentos: "Certificado de exemplo", procuracao: "Procuração de exemplo" }[doc] || "Documento de exemplo";
  return [page("Página 1", 800, 1100, head(800, title) + field(50, 200, ["carteira", "alimentos"].includes(doc) ? "Pessoa" : "Empresa", nome, 700) + rows.slice(0, 5).map(([k, v], i) => field(50, 320 + i * 110, k, v, 700)).join(""))];
}
function Frame({ src, name, onOpen }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <button type="button" className={styles.frame} onClick={onOpen}><img key={src} src={src} alt={name} /><span><Icon name="search" size={20} />Ver grande</span></button>;
}
// eslint-disable-next-line @next/next/no-img-element
const Big = ({ name, src, onClose }) => <Sheet title={name} wide onClose={onClose}><img className={styles.big} src={src} alt={name} /></Sheet>;

/** Os arquivos da API. files: { id do documento: { endereco } }. item: de quem são, para pedir o endereço de novo quando ele vence. */
function LiveViewer({ docs, files = {}, item }) {
  const [at, setAt] = useState(docs[0]?.[0]), [id, name] = docs.find(([x]) => x === at) || docs[0] || [];
  if (!docs.length) return <p className={styles.note}>Nenhum arquivo chegou.</p>;
  return <div className={styles.stay}>{docs.length > 1 && <Chips label="Documentos enviados" options={docs} value={id} onChange={setAt} />}<RealFrame key={id} arquivo={files[id]} name={name} renew={async () => (await renewFiles(item)).novo?.[id]} /></div>;
}
function LivePair({ doc, name, before, files = {}, item }) {
  return <div className={styles.stay}><div className={styles.pair}>{[["O novo", files[doc], "novo"], [`O que vale desde ${before}`, item.anterior?.arquivo, "antes"]].map(([title, arquivo, side]) => <figure key={side}><figcaption>{title}</figcaption><RealFrame arquivo={arquivo} name={`${name}. ${title}`} renew={async () => (await renewFiles(item))[side]?.[doc]} /></figure>)}</div></div>;
}
/** docs: [[id, nome]]. Uma etiqueta por página; tocar na imagem abre grande. */
export const Viewer = (props) => (LIVE ? <LiveViewer {...props} /> : <SampleViewer {...props} />);
/** O novo e o que valia antes, do mesmo tamanho. */
export const Pair = (props) => (LIVE ? <LivePair {...props} /> : <SamplePair {...props} />);
function SampleViewer({ docs, nome, rows }) {
  const pages = useMemo(() => docs.flatMap(([id, name]) => { const l = pagesOf(id, nome, rows); return l.map((p) => ({ id: `${id}-${p.name}`, name: l.length > 1 ? `${name}, ${p.name.toLowerCase()}` : name, src: p.src })); }), [docs, nome, rows]);
  const [at, setAt] = useState(pages[0]?.id), [big, setBig] = useState(false), now = pages.find((p) => p.id === at) || pages[0];
  if (!now) return <p className={styles.note}>Nenhum arquivo chegou.</p>;
  return <div className={styles.stay}>{pages.length > 1 && <Chips label="Documentos enviados" options={pages.map((p) => [p.id, p.name])} value={now.id} onChange={setAt} />}<Frame src={now.src} name={now.name} onOpen={() => setBig(true)} />{big && <Big name={now.name} src={now.src} onClose={() => setBig(false)} />}</div>;
}
function SamplePair({ doc, name, nome, rows, before, old }) {
  const [big, setBig] = useState(null), sides = useMemo(() => [["O novo", rows], [`O que vale desde ${before}`, old]].map(([title, r]) => ({ title, src: pagesOf(doc, nome, r)[0].src })), [doc, nome, rows, old, before]);
  return <div className={styles.stay}><div className={styles.pair}>{sides.map((s) => <figure key={s.title}><figcaption>{s.title}</figcaption><Frame src={s.src} name={`${name}. ${s.title}`} onOpen={() => setBig(s)} /></figure>)}</div>{big && <Big name={big.title} src={big.src} onClose={() => setBig(null)} />}</div>;
}
/** O cadeado antes dos dados. onSee devolve os dados; quem usa guarda só enquanto a folha está aberta. */
export function Locked({ title, text, action, onSee, onData }) {
  const { run, status, problem } = useAction(), see = () => run(async () => onData(await act("seeAccount", onSee)));
  return <div className={styles.locked}><h3>{title}</h3><p>{text} Fica registrado com o seu nome.</p><Button status={status} onClick={see}><Icon name="eye" size={20} />{action}</Button><Problem problem={problem} onRetry={see} /></div>;
}
/** O que cada lado vai ler. items: [[quem, texto]] */
export const Reads = ({ items }) => <div className={styles.reads}>{items.filter(([, t]) => t).map(([who, text]) => <p key={who}><strong>{who} lê</strong>{text}</p>)}</div>;
