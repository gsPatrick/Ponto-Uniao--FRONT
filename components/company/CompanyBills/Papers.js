/** A fatura ou o comprovante em papel, para ver e baixar. kind: "fatura" ou "recibo". */
import { PaperSheet } from "@/components/app/DataCenter/Sheets";
import { billPaper, deadline, receiptPaper } from "@/lib/bills";
import { shortDate } from "@/lib/missions";
import { brl } from "@/lib/themes";

export default function Papers({ kind, bill: b, day, settings, onClose }) {
  const item = kind === "recibo"
    ? { id: `recibo-${b.key}`, pdf: `/empresa/faturas/${b.id}/recibo.pdf`, name: "Comprovante", status: "Pagamento recebido", details: [["Fatura", b.name], ["Valor", brl(b.total)], ["Forma", b.method]], make: () => receiptPaper(b, settings) }
    : { id: `fatura-${b.key}`, pdf: `/empresa/faturas/${b.id}.pdf`, name: `Fatura de ${b.name.toLowerCase()}`, status: deadline(b), details: [["Vencimento", shortDate(b.due)], ["Total", brl(b.total)]], make: () => billPaper(b, day, settings) };
  return <PaperSheet item={item} onClose={onClose} />;
}
