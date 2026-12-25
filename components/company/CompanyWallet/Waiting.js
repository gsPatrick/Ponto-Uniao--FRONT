/** As recargas pedidas e a situação de cada uma. Tocar abre e continua de onde parou. */
import Icon from "@/components/atoms/Icon/Icon";
import bills from "@/components/company/CompanyBills/CompanyBills.module.css";
import Paged from "@/components/molecules/Paged/Paged";
import { Card, List, part } from "@/components/worker/WorkerEarnings/parts";
import { dayOf, unitName } from "@/lib/bills";
import { shortDate } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { PHASES, phaseOf } from "@/lib/topup";
import styles from "./CompanyWallet.module.css";

const FEW = 4;
const ICON = { confirmada: "check", diferente: "check", conferencia: "clock", cancelada: "close", recusada: "info", vencida: "info" };
const on = (at) => shortDate(dayOf(at));
const more = (r, phase) => ({
  aguardando: `Vale até ${on(r.venceEm)}`, conferencia: `${r.informadaPor} avisou que já pagou`, recusada: "Toque para ver o motivo", vencida: "Toque para pedir outra",
  diferente: `Você pediu ${brl(r.valor)}`, confirmada: r.conferidaEm ? `Em ${on(r.conferidaEm)}` : "", cancelada: "",
})[phase];

export default function Waiting({ items, units, onOpen }) {
  if (!items.length) return null;
  const name = unitName(units);
  return (
    <Card title="Recargas" className={bills.wide}>
      <Paged items={items} size={FEW} label="Páginas de recargas">{(slice, page) => (
        <List key={page} className={`${bills.moves} ${styles.waits}`}>{slice.map((r) => {
          const phase = phaseOf(r);
          return (
            <li key={r.id}><button type="button" onClick={() => onOpen(r)}>
              <span className={part.art}><Icon name={ICON[phase] || "wallet"} size={24} /></span>
              <span className={part.name}><strong>{PHASES[phase]}</strong><span>{[name(r.unit), more(r, phase)].filter(Boolean).join(". ")}</span></span>
              <b>{brl(phase === "diferente" ? r.recebido : r.valor)}</b><Icon name="next" size={18} />
            </button></li>
          );
        })}</List>
      )}</Paged>
    </Card>
  );
}
