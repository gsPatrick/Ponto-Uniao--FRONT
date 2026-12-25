"use client";
/** Os atalhos da demonstração. Dois criam um pedido na outra área, para ver o caminho inteiro. */
import Simulate from "@/components/app/Simulate/Simulate";
import { addDays, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { isChecking } from "@/lib/topup";
import { chargeTopUp, informTopUp } from "@/services/billing";
import { getTeam, resetTeam } from "@/services/equipe/store";
import { editData, getSnapshot, ME } from "@/services/missions";
import { publishRules, rulesNow } from "@/services/rules";
import { companyStore } from "@/services/settings";

const SIZES = [["normal", "Dia comum", "Uma semana de trabalho como as outras."], ["poucos", "Começo", "Poucas contas e quase nada na fila."], ["muitos", "Movimento alto", "Centenas de pessoas, empresas e Pix."], ["vazio", "Nada ainda", "O painel antes do primeiro cadastro."]];
const VALUE = 640;

export default function Simulator({ onClose }) {
  const snap = getSnapshot(), shop = companyStore.get();
  const finish = (text) => { notify(text); onClose(); };
  const askTopUp = async () => { const made = await chargeTopUp(shop.unidades[0].id, VALUE); await informTopUp(made.id, true); finish("Recarga pedida."); };
  const appeal = () => {
    const m = snap.missions.find((x) => x.company === "modelo" && x.date < snap.day && !x.canceled);
    const absent = { id: ME, name: snap.worker.name, status: "falta", hoursOk: false, rating: 0 };
    editData((s) => ({ missions: s.missions.map((x) => (x.id === m.id ? { ...x, people: [...x.people.filter((p) => p.id !== ME), absent] } : x)), pause: { mission: m.id, on: today(), until: addDays(today(), 3), appeal: { reason: "Problema de saúde", text: "Passei mal no caminho e não consegui avisar.", on: today() } } }));
    finish("Justificativa enviada.");
  };
  const rival = async () => { const { version, values } = rulesNow(); await publishRules({ base: version, values: { LOW_BALANCE: values.LOW_BALANCE + 50 }, reason: "Aviso mais cedo para as lojas", by: "Outra pessoa da equipe" }); finish("Outra pessoa trocou uma regra."); };
  const cases = [
    { id: "regra", name: "Outra pessoa trocou uma regra", text: "Mude uma regra, volte aqui e simule antes de salvar.", href: "/equipe/regras", run: rival },
    { id: "recarga", name: "A empresa pediu uma recarga", text: `${shop.nome} avisa que pagou R$ 640,00. Confirme aqui e veja o saldo na área da empresa.`, on: (snap.company.recargas || []).some(isChecking), href: "/equipe/dinheiro?aba=recargas", run: askTopUp },
    { id: "justificativa", name: "Uma pessoa justificou a falta", text: "A suspensão dela espera a sua decisão.", on: !!snap.pause?.appeal, href: "/equipe/missoes?aba=suspensao", run: appeal },
  ];
  const starts = SIZES.map(([id, name, text]) => ({ id, name: id === getTeam().tamanho ? `${name} (agora)` : name, text, run: () => { resetTeam(id); finish("Pronto."); } }));
  return <Simulate starts={starts} cases={cases} onReset={() => { resetTeam(); finish("Tudo voltou ao começo."); }} onClose={onClose} />;
}
