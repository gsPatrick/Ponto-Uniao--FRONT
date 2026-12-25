"use client";
/** Para onde a empresa paga. Trocar pede a senha: quem muda a chave muda o destino do dinheiro. */
import TextField from "@/components/molecules/TextField/TextField";
import { Note, Text } from "@/components/equipe/Kit/Kit";
import styles from "./Rules.module.css";

const FIELDS = [["titular", "Nome do titular", "Como aparece no banco."], ["chave", "Chave Pix", "CPF, CNPJ, e-mail, celular ou chave aleatória."], ["banco", "Banco", ""]];
export default function PayTo({ now, draft, change }) {
  const v = { ...now.PAY_TO, ...draft.PAY_TO }, empty = !Object.values(now.PAY_TO).some(Boolean);
  const set = (k, x) => change({ PAY_TO: { [k]: x } });
  return (
    <div className={styles.pay}>
      <form onSubmit={(e) => e.preventDefault()}>
        {FIELDS.map(([k, label, hint]) => <TextField key={k} tight label={label} hint={hint} autoComplete="off" maxLength={120} value={v[k]} onChange={(e) => set(k, e.target.value)} />)}
        <Text label="Instrução para a empresa" hint="Exemplo: mande o comprovante depois de pagar." max={300} value={v.instrucao} onChange={(t) => set("instrucao", t)} />
        <Note>Vale para as recargas pedidas depois da troca. Quem já pediu continua vendo os dados de antes.</Note>
      </form>
      <section aria-label="Como a empresa vê">
        <h3>Como a empresa vê</h3>
        {empty && !draft.PAY_TO ? <p>Sem dados cadastrados. A empresa lê que deve combinar o pagamento com o Ponto União.</p>
          : <dl>{FIELDS.map(([k, label]) => v[k] && <div key={k}><dt>{label}</dt><dd>{v[k]}</dd></div>)}{v.instrucao && <div><dt>Instrução</dt><dd>{v.instrucao}</dd></div>}</dl>}
      </section>
    </div>
  );
}
