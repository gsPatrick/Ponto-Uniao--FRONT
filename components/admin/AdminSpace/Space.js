"use client";
/** Espaço dos arquivos: quanto ocupa, quanto sobra, o que ocupa mais e em que ritmo cresce. O limite é o do plano grátis da Cloudflare. */
import Link from "next/link";
import Icon from "@/components/atoms/Icon/Icon";
import { Blank, Card, Facts } from "@/components/admin/Kit";
import useAdmin from "@/hooks/useAdmin";
import { fileSize, space } from "@/lib/file";
import { count } from "@/lib/missions";
import { FREE_GB, storageNow } from "@/services/admin/armazenamento";
import TestStorage from "./TestStorage";
import { howLong, percent } from "./spaceMath";
import styles from "./Space.module.css";

const KINDS = { documentos: ["Documentos", "doc"], contratos: ["Contratos", "store"], fotos: ["Fotos e logos", "user"], anexos: ["Anexos do suporte", "chat"], comprovantes: ["Comprovantes", "wallet"], comunidade: ["Comunidade", "team"], seguro: ["Seguro", "shield"], cursos: ["Aulas dos cursos", "book"] };
const files = (n) => count(n, "arquivo", "arquivos"), monthOf = (mes, how) => new Date(`${mes}-15T12:00:00`).toLocaleDateString("pt-BR", { month: how }).replace(".", "");
/** De 100 MB para cima, a vírgula só ocupa lugar na coluna. */
const brief = (n) => (n >= 1e8 && n < 1e9 ? Math.min(999e6, Math.round(n / 1e6) * 1e6) : n);
/** As três partes maiores têm cor própria; o resto divide a quarta. */
const tone = (i) => Math.min(i, 3);

function Total({ s, free, cloud }) {
  const over = cloud && s.bytes > free, near = cloud && s.bytes > free * 0.8, of = cloud ? Math.max(free, s.bytes) : s.bytes || 1, long = cloud && howLong(s, free);
  return (
    <section className={styles.total} aria-label="Espaço usado">
      <p className={styles.where}>{cloud ? "Cloudflare" : "Neste servidor"}</p>
      <p className={styles.big}><strong>{space(s.bytes)}</strong>{cloud && <span>de {FREE_GB} GB grátis</span>}</p>
      <div className={styles.bar} role="img" aria-label={cloud ? `${percent(s.bytes, free)} do espaço grátis em uso` : `${space(s.bytes)} em uso`}>{s.tipos.map((t, i) => <i key={t.id} data-tone={tone(i)} style={{ "--w": t.bytes / of }} />)}</div>
      {cloud && <p className={styles.left}><span>{percent(s.bytes, free)} em uso</span><span>{over ? `Passou ${space(s.bytes - free)}` : `${space(free - s.bytes)} livres`}</span></p>}
      {(near || long) && <p className={`${styles.say} ${near ? styles.near : ""}`}>{over ? "O sistema continua funcionando. A Cloudflare cobra o que passar no cartão cadastrado." : near ? "Está perto do limite grátis. Passando dele, a Cloudflare cobra a diferença." : ""}{!over && long && ` ${long}`}</p>}
    </section>
  );
}
function Kinds({ s }) {
  return (
    <Card title="O que ocupa espaço">
      <ul className={styles.kinds}>{s.tipos.map((t, i) => { const [name, icon] = KINDS[t.id] ?? ["Outros arquivos", "doc"]; return (
        <li key={t.id}>
          <span className={styles.icon} aria-hidden="true"><Icon name={icon} size={22} /></span>
          <div><p><strong>{name}</strong><b>{space(t.bytes)}</b></p><span className={styles.part} aria-hidden="true"><i data-tone={tone(i)} style={{ "--w": s.bytes ? t.bytes / s.bytes : 0 }} /></span><p className={styles.small}><span>{files(t.quantos)}</span><span>{percent(t.bytes, s.bytes)}</span></p></div>
        </li>
      ); })}</ul>
    </Card>
  );
}
function Months({ s }) {
  const top = Math.max(1, ...s.meses.map((m) => m.bytes));
  return (
    <Card title="Quanto entrou por mês" text="Só o que ainda está guardado.">
      <ol className={styles.months}>{s.meses.map((m) => <li key={m.mes}><span className="sr-only">{`${monthOf(m.mes, "long")}: ${space(m.bytes)}, ${files(m.quantos)}`}</span><b aria-hidden="true">{m.bytes ? space(brief(m.bytes)).split(" ").map((x) => <span key={x}>{x}</span>) : <span>0</span>}</b><span className={styles.column} aria-hidden="true"><i style={{ "--h": m.bytes / top }} /></span><small aria-hidden="true">{monthOf(m.mes, "short")}</small></li>)}</ol>
    </Card>
  );
}
export default function Space() {
  const s = useAdmin(storageNow), cloud = s?.onde === "cloudflare";
  if (!s) return <p className={styles.say} role="status">Buscando os números.</p>;
  return (
    <div className={styles.root}>
      <Total s={s} free={FREE_GB * 1e9} cloud={cloud} />
      {s.quantos ? <><Kinds s={s} /><Months s={s} /></> : <Blank>Nenhum arquivo ainda. Os números aparecem quando alguém enviar um documento ou uma foto.</Blank>}
      <Card title="Detalhes">
        <Facts rows={[["Arquivos guardados", s.quantos.toLocaleString("pt-BR")], ["Tamanho médio", s.quantos > 0 && fileSize(s.bytes / s.quantos)], ["Maior arquivo", s.maior > 0 && fileSize(s.maior)], ["Documentos antigos, já trocados", s.trocados.toLocaleString("pt-BR")], ["De quem já saiu, com dia para apagar", s.guardados.toLocaleString("pt-BR")], ["Na fila para apagar", s.apagando.toLocaleString("pt-BR")]]} />
      </Card>
      <Card title="Está funcionando?"><TestStorage /></Card>
      <Link className={styles.link} href="/admin/sistema?topico=arquivos">Mudar prazos e tamanhos<Icon name="arrow" size={18} /></Link>
    </div>
  );
}
