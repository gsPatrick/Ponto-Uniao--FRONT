/** Quem não cuida do dinheiro vê, no lugar da tela, quem cuida. Na conta com saldo, a tela de Faturas mostra também o saldo que ela pode usar. */
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import Blank from "@/components/app/Blank/Blank";
import { whoPays } from "@/lib/bills";

export default function NoMoney({ settings }) {
  const names = whoPays(settings);
  return (
    <Blank title="O pagamento fica com outra pessoa." text={`${names ? `Quem cuida de faturas, saldo e cobrança: ${names}.` : "Só o Responsável e o Financeiro cuidam de faturas, saldo e cobrança."} Se precisar de algo, peça a quem cuida.`}>
      <Button as={Link} href="/empresa/missoes">Ver missões</Button>
    </Blank>
  );
}
