"use client";
/** Como a empresa paga: depois, por fatura, ou antes, com saldo em cada unidade. Vale só para missões novas. */
import Link from "next/link";
import Icon from "@/components/atoms/Icon/Icon";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { balances, openBills } from "@/lib/bills";
import { today } from "@/lib/missions";
import { plural, prepaid, seenBills, unitsOf } from "@/lib/company";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { savePayMode } from "@/services/company";
import styles from "./PayMode.module.css";

const MODES = [
  { id: "fatura", icon: "doc", name: "Fatura, depois", text: "Você publica agora e paga no mês seguinte, só pelas horas trabalhadas.", done: "As próximas missões vão para a fatura." },
  { id: "saldo", icon: "wallet", name: "Saldo, antes", text: "Cada unidade tem o próprio saldo. Ao publicar, sai o valor de todos os lugares. O que não for usado volta.", done: "As próximas missões usam o saldo da unidade." },
];

export default function PayMode({ company, settings }) {
  const { run, problem } = useAction();
  const change = async (m) => { if (await run(() => act("savePayMode", savePayMode, m.id))) notify(m.done); };
  const rows = balances(company, unitsOf(settings), false);
  const open = prepaid(settings) ? openBills(seenBills(company.invoices, settings), today()).length : 0;
  const left = prepaid(settings) ? 0 : rows.reduce((t, r) => t + Math.max(0, r.value), 0);
  const empty = rows.filter((b) => b.value <= 0).length;
  return (
    <fieldset className={styles.root}>
      <legend>Como você paga</legend>
      <div className={styles.modes}>
        {MODES.map((m) => (
          <label key={m.id} className={styles.mode}>
            <input type="radio" name="modo" className="sr-only" checked={settings.modo === m.id} onChange={() => change(m)} />
            <Icon name={m.icon} size={26} />
            <span><strong>{m.name}</strong>{m.text}</span>
            <i aria-hidden="true" />
          </label>
        ))}
      </div>
      <Problem problem={problem} />
      <p className={styles.note}>A troca vale para as próximas missões. As já publicadas seguem como estavam. Exemplo: as regras finais ainda serão definidas.{open > 0 && ` ${open === 1 ? "A fatura em aberto continua" : `As ${open} faturas em aberto continuam`} para pagar.`}{left > 0 && ` Os ${brl(left)} de saldo continuam guardados nas unidades.`}</p>
      {prepaid(settings) && rows.length > 0 && <p className={styles.note}>{empty ? `${plural(empty, "unidade está", "unidades estão")} sem saldo e não ${empty === 1 ? "consegue" : "conseguem"} publicar.` : "Todas as unidades têm saldo."} <Link href="/empresa/faturas?aba=saldo">Ver saldo</Link></p>}
    </fieldset>
  );
}
