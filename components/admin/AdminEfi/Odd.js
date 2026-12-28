"use client";
import { useState } from "react";
import Link from "next/link";
import Icon from "@/components/atoms/Icon/Icon";
import Problem from "@/components/app/Problem/Problem";
import Paged from "@/components/molecules/Paged/Paged";
import useAction from "@/hooks/useAction";
import useAdmin from "@/hooks/useAdmin";
import { problemLink, problemText, problemValue } from "@/lib/admin/efi";
import { ago } from "@/lib/admin/queues";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { efiProblemsNow, solveEfiProblem } from "@/services/admin/efi";
import styles from "./Efi.module.css";

/** O dinheiro que não bateu com o sistema: na Conta Efí, tudo; em Recargas, o que é das empresas. Sai daqui quando alguém diz que resolveu. */
export default function Odd({ only, className = "", text = "A Efí avisou destes pagamentos, e eles não bateram com o sistema. Nada foi mudado sozinho." }) {
  const all = useAdmin(efiProblemsNow), list = only ? all.filter((p) => only.includes(p.tipo)) : all, { run, problem } = useAction(), [busy, setBusy] = useState("");
  const solve = async (id) => { setBusy(id); if (await run(() => act("solveEfiProblem", solveEfiProblem, id))) notify("Resolvido. Fica no Registro."); setBusy(""); };
  if (!list.length) return null;
  return (
    <section className={`${styles.box} ${className}`} aria-label="Avisos para conferir"><h2>Avisos para conferir</h2><p>{text}</p>
      <Problem problem={problem} />
      <Paged items={list} size={6} label="Páginas dos avisos">{(slice) => <ul className={styles.odd}>{slice.map((p) => { const [name, text] = problemText(p.tipo), value = problemValue(p.detalhe), to = problemLink(p); return (
        <li key={p.id}><span><strong>{name}{value ? `: ${brl(value)}` : ""}</strong>{text}<small>{ago(p.em)}</small></span>
          <div>{to && <Link className={styles.link} href={to}>Abrir</Link>}<button type="button" className={styles.link} disabled={busy === p.id} aria-label={`Já resolvi: ${name}`} onClick={() => solve(p.id)}><Icon name="check" size={18} />Já resolvi</button></div></li>
      ); })}</ul>}</Paged>
    </section>
  );
}
