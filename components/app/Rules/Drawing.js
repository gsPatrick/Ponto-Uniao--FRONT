/** O desenho de cada regra. Tudo parte da marca: o U é o lugar, o ponto é a pessoa. Os dados vêm em topic.art. */
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import styles from "./Drawing.module.css";

const MOST = 7; // a equipe pode aumentar os números; o desenho mostra até aqui
const at = (i) => ({ "--i": i });

/** Os dias em que dá para reservar, de hoje em diante, e o primeiro ainda fechado. */
function Days({ days, open, closed }) {
  const all = Array.from({ length: days + 1 }, (_, i) => i);
  const shown = all.length > MOST ? [...all.slice(0, MOST - 1), days] : all;
  return (
    <ol className={styles.days} style={{ "--n": shown.length + 1 }}>
      {shown.map((d, i) => <li key={d} style={at(i)}><BrandMark state="join" /><span>{d ? `+${d}` : "Hoje"}</span></li>)}
      <li className={styles.shut} style={at(shown.length)}><BrandMark state="empty" /><span>+{days + 1}</span></li>
      <li className={styles.key}><span>{open}</span><span>{closed}</span></li>
    </ol>
  );
}
/** As seguidas, a que não entra e a folga que recomeça a conta. */
function Row({ max, stop, free }) {
  const shown = Math.min(max, MOST - 2);
  return (
    <ol className={styles.row} style={{ "--n": shown + 1 }}>
      {Array.from({ length: shown }, (_, i) => <li key={i} style={at(i)}><BrandMark state="join" /><span>{i === shown - 1 ? max : i + 1}ª</span></li>)}
      <li className={styles.shut} style={at(shown)}><BrandMark state="empty" /><span>{stop}</span></li>
      <li className={styles.again} style={at(shown + 1)}><span>{free}</span><strong>A conta recomeça</strong></li>
    </ol>
  );
}
/** Uma linha do tempo com três marcos e dois trechos. good é o trecho que a pessoa precisa guardar. */
function Line({ marks, zones, good }) {
  return (
    <div className={styles.line}>
      {zones.map((z, i) => <p key={z} className={i === good ? styles.good : ""}>{z}</p>)}
      <span className={`${styles.track} ${good ? styles.last : ""}`} aria-hidden="true"><i /><b /></span>
      <ol>{marks.map((m) => <li key={m}>{m}</li>)}</ol>
    </div>
  );
}
function Steps({ title, steps }) {
  const top = Math.max(...steps.map(([, , n]) => n));
  return (
    <div className={styles.wide}>
      {title && <p className={styles.cap}>{title}</p>}
      <ol className={styles.stairs}>
        {steps.map(([name, value, n], i) => <li key={name} style={{ ...at(i), "--h": `${Math.max(18, (n / top) * 100)}%` }}><strong>{value}</strong><i aria-hidden="true" /><span>{name}</span></li>)}
      </ol>
    </div>
  );
}
const Path = ({ steps }) => (
  <ol className={styles.path}>
    {steps.map(([name, text], i) => <li key={name} style={at(i)}><BrandMark state={i === steps.length - 1 ? "join" : "empty"} /><p><strong>{name}</strong>{text}</p></li>)}
  </ol>
);
const Sum = ({ title, lines, total }) => (
  <div className={styles.sum}>
    <p className={styles.cap}>{title}</p>
    <dl>
      {lines.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
      <div className={styles.total}><dt>{total[0]}</dt><dd>{total[1]}</dd></div>
    </dl>
  </div>
);
const Ways = ({ ways, end }) => (
  <div className={styles.ways}>
    <ul>{ways.map((w, i) => <li key={w}>{i > 0 && <em>ou</em>}<span>{w}</span></li>)}</ul>
    <p><BrandMark state="join" /><strong>{end}</strong></p>
  </div>
);
const Parts = ({ parts }) => (
  <dl className={styles.parts}>
    {parts.map(([name, n], i) => <div key={name} style={{ ...at(i), "--w": `${n}%` }}><dt>{name}</dt><dd><i aria-hidden="true" />até {n}</dd></div>)}
  </dl>
);
const Sides = ({ sides }) => (
  <div className={styles.sides}>
    {sides.map(([name, items], i) => <div key={name}><h3><BrandMark state={i ? "empty" : "join"} />{name}</h3><ul>{items.map((t) => <li key={t}>{t}</li>)}</ul></div>)}
  </div>
);
const Roles = ({ powers, roles }) => (
  <table className={styles.roles}>
    <thead><tr><td />{roles.map((r) => <th key={r.id} scope="col">{r.name}</th>)}</tr></thead>
    <tbody>
      {powers.map(([id, name]) => (
        <tr key={id}><th scope="row">{name}</th>{roles.map((r) => { const ok = r.can.includes(id); return <td key={r.id}><BrandMark state={ok ? "join" : "empty"} title={ok ? "Pode" : "Não pode"} /></td>; })}</tr>
      ))}
    </tbody>
  </table>
);

const KINDS = { semana: Days, seguidas: Row, linha: Line, degraus: Steps, caminho: Path, conta: Sum, escolha: Ways, partes: Parts, lados: Sides, papeis: Roles };
export default function Drawing({ art: { kind, ...rest } }) {
  const Kind = KINDS[kind];
  return <div className={styles.art}><Kind {...rest} /></div>;
}
