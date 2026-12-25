"use client";
/** Cada troca com o antes, o depois, quem, quando e por quê. Voltar a um valor antigo cria uma versão nova. */
import { useState } from "react";
import Blank from "@/components/app/Blank/Blank";
import Paged from "@/components/molecules/Paged/Paged";
import { Filters } from "@/components/equipe/Kit/Kit";
import { ruleName, ruleText } from "@/lib/equipe/ruleText";
import { when } from "@/lib/equipe/say";
import { addDays, today } from "@/lib/missions";
import { RULE_LIST } from "@/lib/ruleList";
import { rulesHistory, rulesOf } from "@/services/rules";
import styles from "./Rules.module.css";

const RULES = [["", "Toda regra"], ["ROLES", "Funções e valor da hora"], ["PAY_TO", "Dados para receber"], ...RULE_LIST.map((r) => [r.id, r.name])];
const DAYS = [["", "Qualquer dia"], ["0", "Hoje"], ["7", "Últimos 7 dias"], ["30", "Últimos 30 dias"], ["90", "Últimos 90 dias"]];
const plain = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function History({ now, onBack }) {
  const [query, setQuery] = useState("");
  const [rule, setRule] = useState("");
  const [span, setSpan] = useState("");
  const list = rulesHistory({ rule, ...(span && { from: addDays(today(), -Number(span)) }) }).filter((v) => plain(`${v.por} ${v.motivo}`).includes(plain(query.trim())));
  /** O valor inteiro vem da versão: no histórico, a chave Pix aparece escondida. */
  const old = (v, m) => { const before = rulesOf(v.versao - 1); return m.regra === "ROLES" ? { ROLES: { [m.item]: before.ROLES.find((r) => r.id === m.item) } } : m.regra === "PAY_TO" ? { PAY_TO: { [m.item]: before.PAY_TO[m.item] } } : { [m.regra]: before[m.regra] }; };
  const current = (m) => (m.regra === "ROLES" ? now.ROLES.find((r) => r.id === m.item) : m.regra === "PAY_TO" ? null : now[m.regra]);
  return (
    <>
      <Filters search="Buscar pessoa ou motivo" query={query} onQuery={setQuery} picks={[{ label: "Regra", options: RULES, value: rule, onChange: setRule }, { label: "Período", options: DAYS, value: span, onChange: setSpan }]} />
      {!list.length ? <Blank soft={!!(query || rule || span)} title={query || rule || span ? "Nenhuma troca com esse filtro" : "Nenhuma troca ainda"} text="Quando uma regra mudar, aparece aqui o valor de antes, o de depois e o motivo." /> : (
        <Paged items={list} size={8} label="Páginas do histórico" reset={query + rule + span}>{(part) => (
          <ol className={styles.history}>{part.map((v) => (
            <li key={v.versao}>
              <header><h3>Versão {v.versao}</h3><p>{when(v.em)}, por {v.por}</p><p>{v.motivo}</p></header>
              <ul>{v.mudou.map((m) => (
                <li key={m.regra + (m.item || "")}><strong>{ruleName(m.regra, m.item, m)}</strong>
                  <span><s>{ruleText(m.regra, m.antes, m.item)}</s><span className="sr-only"> virou </span><b>{ruleText(m.regra, m.depois, m.item)}</b></span>
                  {m.antes !== null && JSON.stringify(current(m)) !== JSON.stringify(m.antes) && <button type="button" onClick={() => onBack(old(v, m))}>Voltar ao valor de antes</button>}
                </li>
              ))}</ul>
            </li>
          ))}</ol>
        )}</Paged>
      )}
    </>
  );
}
