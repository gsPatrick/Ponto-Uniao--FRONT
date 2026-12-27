"use client";
/** Conta Efí: os passos que pedem a senha do dono. */
import { useEffect, useState } from "react";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { Alert, Amount, Decide, MathRows, Setting, Soft, Total } from "@/components/admin/Kit";
import useAction from "@/hooks/useAction";
import { plural } from "@/lib/company";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { askShare, oldBalance, passOld, setReserve } from "@/services/admin/efi";

/** O saldo que as empresas tinham antes do automático. O valor é lido ao abrir, e a API confere de novo ao confirmar. */
export function PassSheet({ on, onClose, onDone }) {
  const [x, setX] = useState(null), { run, status, problem } = useAction(), load = () => run(async () => setX(await act("oldBalance", oldBalance)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);
  const pass = async ({ senha }) => { try { await act("passOld", passOld, { senha, total: x.total }); } catch (e) { if (["valor-diferente", "mudou-agora", "falta-na-conta"].includes(e.code)) load(); throw e; } onDone(); };
  return <Sheet title="Passar o saldo antigo" onClose={onClose}>{(close) => (!x ? <><Problem problem={problem} onRetry={load} />{!problem && <p role="status">{status === "loading" ? "Lendo a conta na Efí." : "Um instante."}</p>}</>
    : !x.total ? <Soft>Não há saldo antigo para passar. Tudo o que as empresas têm já está na conta Efí.</Soft> : <>
      <Total label={`Saldo antigo de ${plural(x.empresas, "empresa", "empresas")}`} value={x.total} />
      <MathRows rows={[["Saldo antigo", x.total], ["Livre na conta Efí", x.livreNaConta, "−"], ["Falta mandar", x.falta]]} />
      {x.falta > 0 ? <Alert title={`Mande ${brl(x.falta)} para a conta Efí`}><p>Faça a transferência no seu banco. Quando o dinheiro cair, abra esta parte de novo.</p></Alert>
        : !on ? <Alert title="Ligue o pagamento automático antes"><p>O saldo só passa com ele ligado, em Sistema, Pagamento automático.</p></Alert>
        : <Decide password action="Passar o saldo" done="Saldo passado para a conta Efí." onBack={close} onDone={close} onRun={pass} after={["O saldo que cada empresa vê não muda.", "As próximas missões delas são pagas pela Efí.", "O que já começou no manual termina no manual."]} />}
    </>)}</Sheet>;
}
export function ShareSheet({ value, onClose, onDone }) {
  const ask = async ({ senha }) => { const r = await act("askShare", askShare, { senha }); if (!r.feita) throw Object.assign(new Error(r.porque || "A comissão não saiu agora. Tente mais tarde."), { code: "nao-saiu", status: 422 }); onDone(); };
  return <Sheet title="Receber a comissão agora" onClose={onClose}>{(close) => <>
    <Total label="Sua comissão até agora" value={value} />
    <Decide password action="Receber agora" done="Comissão a caminho." onBack={close} onDone={close} onRun={ask} after={["Vai para a chave Pix da sua comissão.", "Sai só o que sobra depois das empresas, das pessoas e da reserva.", "A desta semana sai uma vez só. Pedir de novo não paga duas vezes."]} />
  </>}</Sheet>;
}
export function ReserveSheet({ value, onClose, onDone }) {
  const [v, setV] = useState(value);
  return <Sheet title="Reserva na conta" onClose={onClose}>{(close) => (
    <Decide password ready={v !== value} action="Salvar" done="Reserva salva." onBack={close} onDone={close} onRun={async ({ senha }) => { await act("setReserve", setReserve, { senha, reserva: v }); onDone(); }} after={["Este valor fica sempre na Efí, para tarifas e devoluções.", "A comissão só sai do que passar dele."]}>
      <Setting name="Quanto deixar na conta"><Amount label="Reserva na conta" value={v} unit="R$" min={0} max={100000} step={10} onChange={setV} /></Setting>
    </Decide>
  )}</Sheet>;
}
