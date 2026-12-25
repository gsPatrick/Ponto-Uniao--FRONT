/** Quem não cuida do dinheiro vê, no lugar da tela, quem cuida. Na conta com saldo, a tela de Faturas mostra também o saldo que ela pode usar. */
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import Blank from "@/components/app/Blank/Blank";
import { whoPays } from "@/lib/bills";
import { BILLING } from "@/lib/rules";

export default function NoMoney({ settings }) {
  const names = whoPays(settings);
  return (
    <Blank title="O pagamento fica com outra pessoa." text={`${names ? `Quem cuida de ${BILLING ? "faturas, saldo e cobrança" : "saldo e gastos"}: ${names}.` : `Só o Responsável e o Financeiro cuidam de ${BILLING ? "faturas, saldo e cobrança" : "saldo e gastos"}.`} Se precisar de algo, peça a quem cuida.`}>
      <Button as={Link} href="/empresa/missoes">Ver missões</Button>
    </Blank>
  );
}
