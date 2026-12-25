/** Recargas que ainda não entraram: à espera do pagamento, do banco, ou com o código vencido. Tocar continua de onde parou. */
import Icon from "@/components/atoms/Icon/Icon";
import bills from "@/components/company/CompanyBills/CompanyBills.module.css";
import Paged from "@/components/molecules/Paged/Paged";
import { Card, List, part } from "@/components/worker/WorkerEarnings/parts";
import { chargeUntil, dayOf, isLive, unitName } from "@/lib/bills";
import { shortDate } from "@/lib/missions";
import { brl } from "@/lib/themes";
import styles from "./CompanyWallet.module.css";

const FEW = 4;
const NAME = { pix: "Pix", boleto: "Boleto" };
const says = (r) => (r.informadaEm ? `${r.informadaPor} informou que já pagou. O banco ainda vai confirmar` : isLive(r) ? chargeUntil(r) : `Código vencido em ${shortDate(dayOf(r.venceEm))}. Gere outro se ainda não pagou`);

export default function Waiting({ items, units, onOpen }) {
  if (!items.length) return null;
  const name = unitName(units);
  return (
    <Card title="Recargas esperando pagamento" className={bills.wide}>
      <Paged items={items} size={FEW} label="Páginas de recargas">{(slice, page) => (
        <List key={page} className={`${bills.moves} ${styles.waits}`}>{slice.map((r) => (
          <li key={r.id}><button type="button" onClick={() => onOpen(r)}>
            <span className={part.art}><Icon name="wallet" size={24} /></span>
            <span className={part.name}><strong>{name(r.unit)}, por {NAME[r.metodo]}</strong><span>{says(r)}. Pedida por {r.por}.</span></span>
            <b>{brl(r.valor)}</b><Icon name="next" size={18} />
          </button></li>
        ))}</List>
      )}</Paged>
    </Card>
  );
}
