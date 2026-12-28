"use client";
/** Primeiros passos: tudo que o dono preenche do zero, o que já está pronto e o que ainda impede de abrir. */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { Head } from "@/components/admin/Kit";
import useStart from "@/hooks/useStart";
import { missingOf } from "@/lib/admin/start";
import StartSetup from "./StartSetup";
import styles from "./AdminStart.module.css";

function Step({ step, onAsk, onMark }) {
  const { icon, name, text, href, done, ask, check, need } = step;
  return (
    <li className={done ? styles.done : ""}>
      <span className={styles.icon} aria-hidden="true"><Icon name={done ? "check" : icon} size={22} /></span>
      <div><h3>{name}{done && <span className="sr-only">, pronto</span>}</h3><p>{text}</p></div>
      <div className={styles.acts}>
        {!done && ask ? <Button onClick={onAsk}>{check ? "Conferir" : "Preencher"}</Button> : <Button variant="secondary" href={href}>{done ? "Mudar" : need ? "Abrir" : "Ver"}</Button>}
        {!done && check && !ask && <Button variant="quiet" onClick={() => onMark(true)}>Está certo</Button>}
      </div>
    </li>
  );
}
export default function AdminStart() {
  const { list, mark } = useStart(), [open, setOpen] = useState("");
  if (!list) return null;
  const must = list.filter((x) => x.need), rest = list.filter((x) => !x.need), left = missingOf(list), ready = must.length - left.length;
  const first = left.find((x) => x.ask);
  const row = (x) => <Step key={x.id} step={x} onAsk={() => setOpen(x.id)} onMark={(on) => mark(x.id, on)} />;
  return (
    <>
      <Head title="Primeiros passos" text="O que preencher para abrir o sistema, do começo ao fim." />
      <section data-guia="passos" className={styles.hero} aria-label="Quanto falta">
        <BrandMark key={ready} state={left.length ? "wait" : "join"} />
        <div>
          <h2>{left.length ? `${ready} de ${must.length} prontos` : "Tudo pronto para abrir"}</h2>
          <p>{!left.length ? "O que é obrigatório está preenchido. Abaixo, dê uma olhada no que já veio pronto." : left.length === 1 ? `Falta só um: ${left[0].name.toLowerCase()}.` : `Faltam ${left.length} para abrir com segurança.`}</p>
          <div className={styles.bar} role="progressbar" aria-label="Passos prontos" aria-valuemin={0} aria-valuemax={must.length} aria-valuenow={ready}><i style={{ "--w": ready / must.length }} /></div>
          {first && <Button onClick={() => setOpen("todos")}>Continuar</Button>}
        </div>
      </section>
      <section className={styles.part}><h2>Para abrir</h2><ul>{must.map(row)}</ul></section>
      <section className={styles.part}><h2>Vale conferir</h2><p>Já vem funcionando. Leia com calma e diga se está certo.</p><ul>{rest.map(row)}</ul></section>
      {open && <StartSetup only={open === "todos" ? undefined : open} onDone={() => setOpen("")} />}
    </>
  );
}
/** No Início, enquanto falta algo obrigatório. */
export function StartCard({ left }) {
  return (
    <Link href="/admin/comecar" className={styles.card}>
      <BrandMark state="wait" />
      <span><strong>Falta preparar o sistema</strong><span>{left.length === 1 ? left[0].name : `${left.slice(0, 2).map((x) => x.name).join(", ")}${left.length > 2 ? ` e mais ${left.length - 2}` : ""}`}</span></span>
      <Icon name="next" size={22} />
    </Link>
  );
}
