"use client";
/** Os cartões de regra de um tópico, na ordem de lib/admin/ruleTopics.js. own: { ID: elemento } desenha as que têm jeito próprio. */
import { Fragment } from "react";
import { Card, Rule, SaveBar } from "@/components/admin/Kit";
import styles from "@/components/admin/Kit/Adjust.module.css";
import useRuleDraft from "@/hooks/useRuleDraft";
import { RULE_TOPICS } from "@/lib/admin/ruleTopics";

export default function RuleCards({ topic, draft, own = {} }) {
  return RULE_TOPICS[topic].map((g, i) => {
    const rows = g.rules.filter((r) => !r.show || r.show(draft.values));
    return rows.length > 0 && <Card key={g.title ?? i} title={g.title} text={g.text}>{rows.map(({ own: mine, show, ...r }) => (mine ? own[r.id] && <Fragment key={r.id}>{own[r.id]}</Fragment> : <Rule key={r.id} draft={draft} {...r} />))}</Card>;
  });
}
/** Um tópico só de regras comuns. */
export const ruleTopic = (topic) => function RuleTopic() {
  const draft = useRuleDraft(topic);
  return <div className={styles.topic}><RuleCards topic={topic} draft={draft} /><SaveBar {...draft.bar} /></div>;
};
