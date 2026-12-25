"use client";
/** Applied: as regras gravadas em uma missão, reserva, recarga ou antecipação. Trocar a regra depois não muda o que aparece aqui. */
import { Facts } from "@/components/equipe/Kit/Kit";
import Icon from "@/components/atoms/Icon/Icon";
import { ruleName, ruleText } from "@/lib/equipe/ruleText";
import { rulesOf, useRules } from "@/services/rules";
import styles from "./Applied.module.css";

export default function Applied({ version = 1, ids }) {
  const now = useRules(), values = rulesOf(version);
  return (
    <details className={styles.root}>
      <summary><span><strong>Regras que valem aqui</strong>Versão {version}{now.version > version ? `. A atual é a ${now.version}` : ", a atual"}</span><Icon name="down" /></summary>
      <Facts items={ids.map((id) => [ruleName(id), ruleText(id, values[id])])} />
    </details>
  );
}
