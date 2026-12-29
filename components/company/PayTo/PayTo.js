"use client";
/** Para onde mandar o Pix quando quem confere é a nossa equipe: na recarga e na fatura. */
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import bills from "@/components/company/CompanyBills/CompanyBills.module.css";
import styles from "@/components/company/CompanyWallet/CompanyWallet.module.css";
import { bareKey, KEY_TYPE, typeOfKey } from "@/lib/admin/payTo";
import { notify } from "@/lib/notify";

const HELP = "/empresa/configuracoes?topico=ajuda";
/** Os dados que valiam no pedido. Sem nenhum cadastrado, a empresa combina com a nossa equipe. */
export default function PayTo({ to, help = HELP }) {
  if (!to) return (
    <div className={bills.code}>
      <p><strong>Combine o pagamento com o Ponto União.</strong> Fale com a nossa equipe, pague do jeito combinado e avise aqui.</p>
      <Button as={Link} href={help} variant="secondary" full>Falar com a nossa equipe</Button>
    </div>
  );
  const type = KEY_TYPE[to.tipo || typeOfKey(to.chave)];
  const copy = async () => { try { await navigator.clipboard.writeText(bareKey(to)); notify("Chave copiada."); } catch { notify("Não deu para copiar."); } };
  const rows = [[`Chave Pix${type ? ` (${type.name})` : ""}`, to.chave], ["Titular", to.titular], ["Banco", to.banco]].filter(([, v]) => v);
  return (
    <div className={bills.code}>
      {rows.length > 0 && <dl className={styles.payto}>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      {to.instrucao && <p>{to.instrucao}</p>}
      {to.chave && <Button variant="secondary" full onClick={copy}>Copiar chave</Button>}
    </div>
  );
}
