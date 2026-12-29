"use client";
/** Resumo da missão com a conta aberta, e a prévia do que o autônomo vê. */
import Button from "@/components/atoms/Button/Button";
import Counter from "@/components/atoms/Counter/Counter";
import Icon from "@/components/atoms/Icon/Icon";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Vacancies from "@/components/molecules/Vacancies/Vacancies";
import Link from "next/link";
import siteRoles from "@/components/site/SiteRoles/roles";
import useFeeName from "@/hooks/useFeeName";
import { plural } from "@/lib/company";
import { count, dayName, dayShort, role, spanText } from "@/lib/missions";
import { perkNames, remindersOf } from "@/lib/perks";
import { brl, fit } from "@/lib/themes";
import { hoursText, needsList } from "./form";
import styles from "./CompanyPublish.module.css";

const SHOWN = 4;
const CROWD = 8; // acima disso os lugares ficam menores
const listed = (days) => (days.length > SHOWN ? `${days.slice(0, SHOWN).map(dayShort).join("; ")} e mais ${days.length - SHOWN}` : days.map(dayShort).join("; "));

/** Saldo da unidade, quando a empresa paga antes. ask: a quem pedir, para quem não mexe com dinheiro. */
function Wallet({ wallet, unit, total, ask, tried }) {
  const left = Math.round((wallet - total) * 100) / 100;
  return (
    <section data-part="saldo" tabIndex={-1} className={`${styles.wallet} ${tried && left < 0 ? styles.wrong : ""}`} aria-label="Saldo da unidade">
      <dl className={styles.math}>
        <div><dt>Saldo de {unit}</dt><dd>{brl(wallet)}</dd></div>
        <div><dt>{left < 0 ? "Falta" : "Fica depois de publicar"}</dt><dd key={left}>{brl(Math.abs(left))}</dd></div>
      </dl>
      {left < 0 && <p>{ask ? `Para publicar, a unidade precisa de mais saldo. ${ask}` : <><Link href="/empresa/faturas?aba=saldo">Adicionar saldo</Link>. O que você preencheu fica guardado nesta aba.</>}</p>}
    </section>
  );
}

/** wallet: saldo da unidade, ou null se a empresa paga por fatura. askLimit: a quem pedir, para quem não vê os valores do limite da empresa. */
export default function Summary({ mission: m, people, pct, fee, total, opens, over, twin, wallet, ask, askLimit, status, failed, tried, wrong, onPreview, onSend }) {
  const feeName = useFeeName();
  const extras = [...perkNames(m), ...needsList(m.role, m.needs)];
  const math = [[m.bonus ? `Por hora, com +${m.bonus}%` : "Por hora", brl(m.rate)], ["Tempo por pessoa", spanText(m.hours)], ["Pessoas", String(m.seats)], ["Dias", String(m.days.length)]];
  const bill = [["Valor das pessoas", brl(people)], [`${feeName}, ${pct.toLocaleString("pt-BR")}%`, brl(fee)], ["Total", brl(total)]];
  return (
    <aside className={styles.side} aria-label="Resumo">
      <div className={styles.summary}>
        <div className={styles.top}>
          <h2 key={m.role}>{m.role ? role(m.role).name : "Sua missão"}</h2>
          <RoleArt role={m.role || "caixa"} className={`${styles.big} ${m.role ? "" : styles.dim}`} />
        </div>
        <ul className={styles.facts}>
          <li><Icon name="pin" />{m.unit || "Escolha a unidade"}</li>
          <li><Icon name="calendar" />{m.days.length ? listed(m.days) : "Escolha os dias"}</li>
          <li><Icon name="clock" />{hoursText(m)}</li>
          {extras.length > 0 && <li><Icon name="list" />{extras.join(", ")}</li>}
        </ul>
        {(twin || over > 0) && (
          <div className={styles.warn}>
            {twin && <p>Já existe uma missão desta função que bate com esse horário: {twin}.</p>}
            {over > 0 && <p>{m.days.length > 1 ? "Com elas" : "Com ela"}, o mês pode passar {askLimit ? `do limite da empresa. Para mudar o limite, ${askLimit[0].toLowerCase()}${askLimit.slice(1)}` : `${brl(over)} do limite da empresa.`}</p>}
          </div>
        )}
        <div className={`${styles.seats} ${m.seats > CROWD ? styles.crowd : ""}`}><Vacancies total={m.seats} filled={0} /></div>
        <dl className={styles.math}>{math.map(([k, v]) => <div key={k}><dt>{k}</dt><dd key={v}>{v}</dd></div>)}</dl>
        <dl className={`${styles.math} ${styles.bill}`}>{bill.map(([k, v]) => <div key={k}><dt>{k}</dt><dd key={v}>{v}</dd></div>)}</dl>
        {wallet !== null && m.unit && <Wallet wallet={wallet} unit={m.unit} total={total} ask={ask} tried={tried} />}
        <div className={styles.notes}>
          {opens && <p>{opens}</p>}
          <p>Conta com todos os lugares ocupados. {wallet === null ? "Só entra na cobrança o que for trabalhado." : `O que não for trabalhado volta para o saldo${pct > 0 ? ", com a taxa" : ""}.`}</p>
          <button type="button" onClick={onPreview} disabled={!m.role}><Icon name="eye" size={22} />Ver como aparece</button>
        </div>
      </div>
      <div className={styles.bar}>
        <p><span>{m.days.length > 1 ? count(m.days.length) : "Total"}</span><strong style={fit(total)}><Counter value={total} duration={500} /></strong></p>
        <Button status={status} onClick={onSend}>Publicar</Button>
        {tried && wrong && <p className={styles.miss} aria-hidden="true">{wrong}</p>}
        {!wrong && failed && <div className={styles.failed}>{failed}</div>}
      </div>
    </aside>
  );
}

export function PreviewSheet({ mission: m, onClose }) {
  const value = Math.round(m.rate * m.hours * 100) / 100;
  return (
    <Sheet title="Como aparece" onClose={onClose}>
      <div className={styles.see}>
        <div className={styles.hero}><p><strong>{brl(value)}</strong>{spanText(m.hours)}, {brl(m.rate)} por hora</p><RoleArt role={m.role} className={styles.big} /></div>
        <h3>{role(m.role).name}</h3>
        <ul className={styles.facts}>
          <li><Icon name="clock" />{m.days.length ? dayName(m.days[0]) : "Dia a escolher"}, {hoursText(m)}</li>
          <li><Icon name="pin" />{[m.place, m.unit, m.address].filter(Boolean).join(", ")}</li>
          <li><Icon name="user" />{plural(m.seats, "lugar", "lugares")}</li>
        </ul>
        <h4>O que você vai fazer</h4>
        <p>{role(m.role).text || siteRoles.find((r) => r.id === m.role)?.text}</p>
        {m.notes && <p>{m.notes}</p>}
        {m.perks.length > 0 && <><h4>O que a loja oferece</h4><p>{perkNames(m).join(", ")}</p></>}
        <h4>Antes de ir</h4><p>{remindersOf({ role: m.role, perks: m.perks }).map(([, t]) => t).join(" ")}</p>
        {needsList(m.role, m.needs).length > 0 && <><h4>Para reservar</h4><p>{needsList(m.role, m.needs).join(". ")}</p></>}
      </div>
    </Sheet>
  );
}
