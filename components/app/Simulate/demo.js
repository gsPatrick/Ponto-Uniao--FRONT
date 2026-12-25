/** O que Simular liga e desliga nas configurações. Nenhuma regra muda, só a situação da conta de exemplo. */
import { docOf, inReview, SAMPLE } from "@/components/app/ExtraDoc/docs";
import { REVIEW } from "@/components/app/Disabled/Disabled";
import { termsNow } from "@/components/app/Terms/now";
import { addDays, today } from "@/lib/missions";
import { setTrouble } from "@/services/trouble";
import { clearRefused } from "@/lib/outbox";
import { companyStore, workerStore } from "@/services/settings";

const OLD = "0.0"; // versão de exemplo, anterior à de agora
const DAYS = 7;
const FUTURE = "99.0.0"; // nenhum aplicativo chega nela
const LATE = "exemplo-atrasado"; // pedido sobre dados que passou do prazo
const LATE_DAYS = 20;
const WHY = {
  autonomo: "Mais de uma pessoa usou a mesma conta. Este motivo é um exemplo.",
  empresa: "As missões não eram como estavam descritas. Este motivo é um exemplo.",
};
/** Fecha o pedido de documento e devolve a situação que ele tinha mudado. */
function dropDoc({ docPedido, documentos }) {
  const { [docPedido?.doc]: _, ...rest } = documentos;
  return { docPedido: null, documentos: inReview(docPedido) ? rest : documentos };
}

/** Situações iguais nas duas áreas. */
export function sharedCases(area, store, settings) {
  const off = settings.conta === "desativada";
  const { docPedido: ask, aceite } = settings;
  const { version } = termsNow(settings, area);
  const late = settings.pedidos.some((p) => p.id === LATE);
  return [
    { id: "termos", name: "Termos novos", text: "A área pede um novo aceite.", on: aceite !== version, set: (on) => store.save({ aceite: on ? OLD : version }) },
    { id: "documento", name: "Documento pedido", text: `${docOf(area, SAMPLE[area].doc).name}, com ${DAYS} dias de prazo.`, on: !!ask && !ask.recusado, href: `/${area}/documentos`,
      set: (on) => store.save(on ? { docPedido: { ...SAMPLE[area], ate: addDays(today(), DAYS) } } : dropDoc(settings)) },
    { id: "recusado", name: "Documento recusado", text: "O envio voltou com um motivo, e o prazo já passou.", on: !!ask?.recusado, href: `/${area}/documentos`,
      set: (on) => store.save(on ? { docPedido: { ...SAMPLE[area], motivo: "A imagem enviada não estava legível.", recusado: true, enviado: addDays(today(), -3), ate: addDays(today(), -1) } } : dropDoc(settings)) },
    { id: "atrasado", name: "Pedido sobre dados atrasado", text: "A resposta passou do prazo de 15 dias.", on: late, href: `/${area}/documentos?aba=lgpd`,
      set: (on) => store.save({ pedidos: [...(on ? [{ id: LATE, tipo: "acesso", texto: "", data: addDays(today(), -LATE_DAYS), situacao: "atendimento" }] : []), ...settings.pedidos.filter((p) => p.id !== LATE)] }) },
    { id: "impedida", name: "Exclusão impedida", text: "Excluir a conta mostra o que falta resolver.", on: settings.impedida, href: `/${area}/configuracoes?topico=privacidade`, set: (on) => store.save({ impedida: on }) },
    { id: "antigo", name: "Aplicativo antigo", text: "A versão parou de funcionar e pede para atualizar.", on: !!settings.appMinimo, set: (on) => store.save({ appMinimo: on ? FUTURE : "" }) },
    { id: "desativada", name: "Conta desativada", text: "Troca a área por uma tela com o motivo e a revisão.", on: off, set: (on) => store.save(on ? { conta: "desativada", contaMotivo: WHY[area] } : { conta: "ativa", contaMotivo: "" }) },
  ];
}

/** Recomeçar: as duas áreas usam os mesmos dados, então as duas voltam ao normal. */
export function resetCases() {
  setTrouble("");
  clearRefused();
  for (const store of [workerStore, companyStore]) {
    const s = store.get();
    store.save({ ...dropDoc(s), conta: "ativa", contaMotivo: "", termos: null, impedida: false, appMinimo: "", pedidos: s.pedidos.filter((p) => p.id !== LATE), aceite: termsNow({}, store === companyStore ? "empresa" : "autonomo").version, aceites: [], chamados: s.chamados.filter((c) => c.tipo !== REVIEW) });
  }
  companyStore.save({ quem: companyStore.get().gestores.find((g) => g.papel === "dono")?.id || companyStore.defaults.quem });
}
