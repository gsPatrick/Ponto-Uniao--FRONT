"use client";
/**
 * Uma regra de lib/ruleList.js como linha de ajuste, já com o controle certo, os limites e o "Voltar ao que era antes".
 *   <Rule id="COMPANY_FEE" draft={draft} name="Taxa da empresa" text="Quanto a empresa paga a mais." example={(v) => <>Uma missão de R$ 100,00 custa <b>{brl(100 + v)}</b>.</>} />
 * name e text são opcionais: sem eles, valem os da lista. hour: o valor é uma hora do dia, e não uma quantidade de horas. start: com quanto liga o que estava desligado.
 * min e max: (todas) => o limite que outra regra impõe. each, base e add: os nomes dos valores de uma lista. options: nomes mais curtos.
 * A função que tem valor próprio não muda com a geral, e a linha diz qual é.
 */
import { BY_ROLE, RULE } from "@/lib/ruleList";
import { namesOf } from "@/lib/admin/roles";
import { Amount, Choice, Hour, Setting, Toggle, Values, Weekday } from "./Adjust";
import styles from "./Adjust.module.css";

export default function Rule({ id, draft, name, text, example, hour, start, unit, min, max, each, base, add, options = RULE[id].options }) {
  const rule = RULE[id], value = draft.value(id), all = draft.values, label = name || rule.name, set = (v) => draft.set(id, v), per = rule.per || 1, off = rule.off !== undefined && start !== undefined;
  const low = Math.max(off ? rule.step : rule.min, min?.(all) ?? -Infinity), high = Math.min(rule.max, max?.(all) ?? Infinity), kind = unit || rule.unit, list = Array.isArray(value);
  const amount = <Amount label={label} value={Number((value * per).toFixed(2))} unit={kind} min={low} max={high} step={rule.step} zero={rule.off === 0 ? "Desligado" : undefined} onChange={(n) => set(n / per)} />;
  const control = id === "PAYOUT_DAY" ? <Weekday label={label} value={value} onChange={set} />
    : options?.every(([v]) => typeof v === "boolean") ? <Toggle label={label} value={value} onChange={set} />
      : options ? <Choice label={label} options={options} value={value} onChange={set} />
        : hour ? <Hour label={label} value={value} min={rule.min} max={rule.max} onChange={set} />
          : list ? <Values label={label} values={value} unit={kind} per={per} min={rule.min} max={rule.max} step={rule.step} rising={rule.rising} exact={rule.exact} most={rule.list} keep={rule.keep} base={base?.(all)} each={each || ((i) => `${i + 1}º`)} add={add} onChange={set} />
            : off ? <div className={styles.both}>{value !== rule.off && amount}<Toggle label={label} value={value !== rule.off} onChange={(on) => set(on ? Math.min(high, Math.max(low, start)) : rule.off)} /></div> : amount;
  const own = !draft.role && BY_ROLE.includes(id) && all.ROLES ? all.ROLES.filter((r) => r.rules?.[id] !== undefined && r.rules[id] !== null) : [];
  return (
    <Setting name={label} text={text ?? rule.text} example={example?.(value, all)} was={draft.was(id)} onUndo={() => draft.undo(id)} wide={id === "PAYOUT_DAY" || list || (options?.length > 3)}
      note={own.length > 0 && `${namesOf(own)} ${own.length === 1 ? "tem valor próprio e não muda" : "têm valor próprio e não mudam"} por aqui.`}>{control}</Setting>
  );
}
