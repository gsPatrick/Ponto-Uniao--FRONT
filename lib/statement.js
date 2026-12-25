import { role } from "@/lib/missions";

const money = (n) => n.toFixed(2).replace(".", ",");
/** Planilha dos Pix enviados. Ponto e vírgula, que o Excel em português abre direto. */
const statement = (list) => ["Pagamento;Tipo;Data da missão;Função;Loja;Valor;Taxa do Pix",
  ...list.flatMap((p) => p.items.map((i, n) => [p.date, p.credito ? "Crédito" : p.early ? "Antecipado" : "Repasse", i.date, role(i.role).name, i.place, money(i.pay), money(n ? 0 : p.fee)].join(";")))].join("\r\n");
export default statement;
