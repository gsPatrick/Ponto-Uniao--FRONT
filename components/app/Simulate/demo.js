/** O que Simular liga e desliga nas configurações. Nenhuma regra muda, só a situação da conta de exemplo. */
import { docOf, inReview, SAMPLE } from "@/components/app/ExtraDoc/docs";
import { REVIEW } from "@/components/app/Disabled/review";
import { termsNow } from "@/components/app/Terms/now";
import { addDays, role, today } from "@/lib/missions";
import { onlyOn } from "@/lib/parts";
import { setTrouble } from "@/services/trouble";
import { clearRefused } from "@/lib/outbox";
import { autoIssue, DEMO_OFF, demoAutoIssue, demoNoPlace, demoPersonLeft, demoRoleOff, demoUnconfirmed, noPlace, personLeft, reviews, unconfirmed } from "@/services/missions";
import { resetConfig } from "@/services/config";
import { resetRules } from "@/services/rules";
import { communityCase, demoCommunity } from "@/services/community";
import { classCase, demoClasses, leaveAllClasses } from "@/services/classes";
import { demoAnswers, demoDiscount, demoPartBack, demoPix, hasAnswers, partBack, pixCase } from "@/services/money";
import { demoMany, hasMany } from "@/services/many";
import { demoReviewAnswers, demoNoShirt, demoShirtRefused, demoTips, demoWorkCard, hasReviewAnswers, hasTipAnswers, workCardCase } from "@/services/profile";
import { companyStore, workerStore } from "@/services/settings";

const OLD = "0.0"; // versão de exemplo, anterior à de agora
const DAYS = 7;
const FUTURE = "99.0.0"; // nenhum aplicativo chega nela
const LATE = "exemplo-204815"; // pedido sobre dados que passou do prazo; a pessoa vê só o número
const LATE_DAYS = 20;
const UNREADABLE = "Não deu para ler o arquivo. Envie de novo, com a imagem inteira e nítida.";
const WHY = {
  autonomo: "Mais de uma pessoa usou a mesma conta. Este motivo é um exemplo.",
  empresa: "As missões não eram como estavam descritas. Este motivo é um exemplo.",
};
/** Fecha o pedido de documento e devolve a situação que ele tinha mudado. */
function dropDoc({ docPedido, documentos }) {
  const { [docPedido?.doc]: _, ...rest } = documentos;
  return { docPedido: null, documentos: inReview(docPedido) || docPedido?.suporte ? rest : documentos };
}

/** Situações iguais nas duas áreas. */
export function sharedCases(area, store, settings) {
  const off = settings.conta === "desativada";
  const { docPedido: ask, aceite } = settings;
  const { version } = termsNow(settings, area);
  const late = settings.pedidos.some((p) => p.id === LATE);
  return [
    { id: "muitos", name: "Muitos dados", text: "Listas longas, valores enormes e textos no limite, nas duas áreas.", on: hasMany(), href: `/${area}`, set: demoMany },
    { id: "termos", name: "Termos novos", text: "A área pede um novo aceite.", on: aceite !== version, set: (on) => store.save({ aceite: on ? OLD : version }) },
    { id: "documento", name: "Documento pedido", text: `${docOf(area, SAMPLE[area].doc).name}, com ${DAYS} dias de prazo.`, on: !!ask && !ask.recusado, href: `/${area}/documentos`,
      set: (on) => store.save(on ? { docPedido: { ...SAMPLE[area], ate: addDays(today(), DAYS) } } : dropDoc(settings)) },
    { id: "recusado", name: "Documento recusado", text: "O envio voltou com um motivo, e o prazo já passou.", on: !!ask?.recusado && !ask.suporte, href: `/${area}/documentos`,
      set: (on) => store.save(on ? { docPedido: { ...SAMPLE[area], motivo: "A imagem enviada não estava legível.", recusado: true, enviado: addDays(today(), -3), ate: addDays(today(), -1) } } : dropDoc(settings)) },
    { id: "troca-recusada", name: "Troca recusada", text: `${docOf(area, SAMPLE[area].doc).name}: o arquivo novo não serviu, e o aprovado voltou a valer.`, on: !!settings.recusados[SAMPLE[area].doc], href: `/${area}/documentos`,
      set: (on) => { const doc = SAMPLE[area].doc, { [doc]: _, ...rest } = settings.recusados, { [doc]: __, ...papers } = settings.documentos; store.save({ recusados: on ? { ...rest, [doc]: UNREADABLE } : rest, documentos: on ? { ...papers, [doc]: "ok" } : papers }); } },
    { id: "atrasado", name: "Pedido sobre dados atrasado", text: "A resposta passou do prazo.", on: late, href: `/${area}/documentos?aba=lgpd`,
      set: (on) => store.save({ pedidos: [...(on ? [{ id: LATE, tipo: "acesso", texto: "", data: addDays(today(), -LATE_DAYS), situacao: "atendimento" }] : []), ...settings.pedidos.filter((p) => p.id !== LATE)] }) },
    { id: "impedida", name: "Exclusão impedida", text: "Excluir a conta mostra o que falta resolver.", on: settings.impedida, href: `/${area}/configuracoes?topico=privacidade`, set: (on) => store.save({ impedida: on }) },
    { id: "antigo", name: "Aplicativo antigo", text: "A versão parou de funcionar e pede para atualizar.", on: !!settings.appMinimo, set: (on) => store.save({ appMinimo: on ? FUTURE : "" }) },
    { id: "desativada", name: "Conta desativada", text: "Troca a área por uma tela com o motivo e a revisão.", on: off,
      set: (on) => { store.save(on ? { conta: "desativada", contaMotivo: WHY[area] } : { conta: "ativa", contaMotivo: "" }); if (on && area === "autonomo") leaveAllClasses(); } },
  ];
}

const CHECKING = { doc: SAMPLE.autonomo.doc, motivo: "Não conseguimos aceitar este documento. Fale com o suporte para saber o que fazer.", ate: "", recusado: true, suporte: true };
const UNLOCK = () => workerStore.save({ verificacao: false, ...dropDoc(workerStore.get()) });
/** A carteira e a verificação dividem a mesma marca na conta: ligar uma desfaz a outra. */
const card = (kind) => { if (workerStore.get().verificacao) UNLOCK(); demoWorkCard(kind); };
const PIX = "Esta conta ainda não recebeu um Pix.";
/** Só no autônomo: dinheiro e perfil. O mesmo Pix ou a mesma carteira fica em uma situação por vez. */
export function workerCases(settings, data) {
  const pix = pixCase(data), sent = workCardCase(settings), classes = classCase(settings), talk = communityCase(settings), paid = data.paid.length > 0, list = reviews(data);
  const one = (now, id, go) => ({ on: now === id, set: (on) => go(on ? id : "") });
  return onlyOn([
    { id: "verificacao", name: "Conta em verificação", text: "Não dá para reservar, e a carteira e um documento só andam com o suporte.", on: settings.verificacao, href: "/autonomo/documentos",
      set: (on) => { if (!on) { UNLOCK(); return demoWorkCard(""); } demoWorkCard("verificacao"); workerStore.save({ docPedido: CHECKING, documentos: { ...workerStore.get().documentos, [CHECKING.doc]: "falta" } }); } },
    { id: "identidade", name: "Identidade em análise", text: "A pessoa trocou o documento com foto. Sem ele aprovado, não dá para reservar.", on: settings.documentos.identidade === "analise", href: "/autonomo/missoes",
      set: (on) => { const s = workerStore.get(), { identidade: _, ...papers } = s.documentos, { identidade: __, ...swapped } = s.trocados; workerStore.save({ documentos: on ? { ...papers, identidade: "analise" } : papers, trocados: on ? { ...swapped, identidade: today() } : swapped }); } },
    { id: "registro", name: "Check-out sem internet", text: "O servidor preencheu os horários, e a pessoa pode corrigir.", on: autoIssue(data), set: demoAutoIssue, href: "/autonomo/missoes?aba=minhas" },
    { id: "semkm", name: "Endereço não localizado", text: "As missões aparecem sem distância.", on: noPlace(data), set: demoNoPlace, href: "/autonomo/missoes" },
    { id: "semconfirmar", name: "Presença não confirmada", text: "A pessoa perde o lugar e fica suspensa, sem contar falta.", on: unconfirmed(data), set: demoUnconfirmed, href: "/autonomo/pausa" },
    { id: "pix-enviando", name: "Pix a caminho", text: "O banco ainda não confirmou o envio.", ...one(pix, "enviando", demoPix), href: "/autonomo/ganhos", off: paid ? "" : PIX },
    { id: "pix-devolvido", name: "Pix devolvido", text: "O banco não encontrou a chave.", ...one(pix, "falhou", demoPix), href: "/autonomo/ganhos", off: data.next.items.length ? "" : "Esta conta ainda não tem um valor para receber." },
    { id: "pix-parte", name: "Parte de um Pix voltou", text: "O que voltou fica no saldo, para o próximo Pix.", on: partBack(data), set: demoPartBack, href: "/autonomo/ganhos", off: paid || partBack(data) ? "" : PIX },
    { id: "desconto", name: "Ganho com desconto", text: "A análise terminou e tirou uma parte do valor.", on: !!data.descontados?.length, set: demoDiscount, href: "/autonomo/ganhos?aba=extrato", off: paid ? "" : PIX },
    { id: "contestacoes", name: "Contestações respondidas", text: "Um valor corrigido e um mantido.", on: hasAnswers(settings), set: demoAnswers, href: "/autonomo/ganhos?aba=extrato", off: paid ? "" : PIX },
    { id: "carteira-analise", name: "Carteira em análise", text: "A equipe ainda não respondeu.", ...one(sent, "analise", card), href: "/autonomo/perfil?aba=cursos" },
    { id: "carteira-aceita", name: "Carteira aceita", text: "A função abre sem o curso.", ...one(sent, "aceita", card), href: "/autonomo/perfil?aba=cursos" },
    { id: "carteira-recusada", name: "Carteira recusada", text: "Volta com o motivo e dá para enviar outra.", ...one(sent, "recusada", card), href: "/autonomo/perfil?aba=cursos" },
    { id: "carteira-voltou", name: "Troca da carteira recusada", text: "O arquivo novo não serviu, e a carteira de antes voltou a valer.", ...one(sent, "voltou", card), href: "/autonomo/perfil?aba=cursos" },
    { id: "turmas-minhas", part: "turmas", name: "Inscrito em turmas", text: "Presenciais marcadas, canceladas e concluídas.", ...one(classes, "minhas", demoClasses), href: "/autonomo/perfil?aba=cursos" },
    { id: "turmas-muitas", part: "turmas", name: "Muitas turmas", text: "Quatorze turmas, algumas lotadas.", ...one(classes, "muitas", demoClasses), href: "/autonomo/perfil?aba=cursos" },
    { id: "turmas-vazio", part: "turmas", name: "Nenhuma turma", text: "A equipe ainda não marcou aula presencial.", ...one(classes, "vazio", demoClasses), href: "/autonomo/perfil?aba=cursos" },
    { id: "camiseta", part: "camiseta", name: "Camiseta recusada", text: "O pedido voltou com um motivo.", on: settings.camiseta?.estado === "recusada", set: demoShirtRefused, href: "/autonomo/camiseta" },
    { id: "sem-camiseta", part: "camiseta", name: "Sem a camiseta", text: "A equipe ainda não marcou que você recebeu. O check-in fica fechado.", on: !settings.camisetaEm, set: demoNoShirt, href: "/autonomo" },
    { id: "dicas", part: "comunidade", name: "Dicas respondidas", text: "Uma publicada e uma recusada.", on: hasTipAnswers(settings), set: demoTips, href: "/autonomo/comunidade?aba=dicas" },
    { id: "conversas-respostas", part: "comunidade", name: "Publicações respondidas", text: "Uma apareceu, uma saiu com o motivo e uma espera.", ...one(talk, "respostas", demoCommunity), href: "/autonomo/comunidade" },
    { id: "conversas-cheias", part: "comunidade", name: "Comunidade cheia", text: "Muitas conversas, com textos no limite.", ...one(talk, "cheia", demoCommunity), href: "/autonomo/comunidade" },
    { id: "conversas-vazias", part: "comunidade", name: "Comunidade vazia", text: "Ninguém publicou ainda.", ...one(talk, "vazia", demoCommunity), href: "/autonomo/comunidade" },
    { id: "avaliacoes", name: "Avaliações respondidas", text: "Uma nota saiu e outra ficou.", on: hasReviewAnswers(settings), set: (on) => demoReviewAnswers(on, list), href: "/autonomo/perfil?aba=reputacao", off: list.length ? "" : "Esta conta ainda não tem avaliações." },
  ]);
}

const SECOND = "g901"; // Responsável de exemplo, para quem usa a conta poder sair
/** Só na empresa. Sem outro Responsável, a folha de deixar a empresa explica por que não dá. */
export const companyCases = (store, { gestores, encerramentoPedidoEm, verificacao, semProcuracao, docPedido }, data) => [
  { id: "outro-dono", name: "Outro Responsável", text: "Com duas pessoas neste papel, uma pode deixar a empresa.", on: gestores.some((g) => g.id === SECOND), href: "/empresa/configuracoes?topico=privacidade",
    set: (on) => { const rest = store.get().gestores.filter((g) => g.id !== SECOND); store.save({ gestores: on ? [...rest, { id: SECOND, nome: "Teresa Monteiro", email: "teresa@exemplo.com", papel: "dono", unidade: "" }] : rest }); } },
  { id: "funcao", name: "Função desligada", text: `${role(DEMO_OFF).name} sai de Publicar. As missões que já existem continuam.`, on: !!data?.company.closed?.length, href: "/empresa/nova", set: demoRoleOff },
  { id: "saiu", name: "Pessoa que excluiu a conta", text: "O nome e a foto somem, e as missões ficam.", on: !!data && personLeft(data), href: "/empresa/missoes", set: demoPersonLeft },
  { id: "verificacao", name: "Empresa em verificação", text: "Não dá para publicar nem aumentar lugares. O resto continua.", on: verificacao && !!docPedido?.suporte, href: "/empresa/nova",
    set: (on) => { const doc = SAMPLE.empresa.doc; store.save(on ? { verificacao: true, docPedido: { ...CHECKING, doc }, documentos: { ...store.get().documentos, [doc]: "falta" } } : { verificacao: false, ...dropDoc(store.get()) }); } },
  { id: "procuracao", name: "Procurador sem procuração", text: "Quem abriu a conta não publica nem aumenta lugares até a equipe aprovar.", on: !!semProcuracao, href: "/empresa/nova",
    set: (on) => { const { procuracao: _, ...papers } = store.get().documentos; store.save(on ? { semProcuracao: { estado: "falta" }, docPedido: { doc: "procuracao", motivo: "A procuração que temos venceu." }, documentos: { ...papers, procuracao: "falta" } } : { semProcuracao: null, docPedido: null, documentos: papers }); } },
  { id: "encerrando", name: "Empresa sendo encerrada", text: "Não dá para publicar nem pôr saldo.", on: !!encerramentoPedidoEm, href: "/empresa/nova", set: (on) => store.save({ encerramentoPedidoEm: on ? new Date().toISOString() : "" }) },
];

/** Recomeçar: as duas áreas usam os mesmos dados, então as duas voltam ao normal. */
export function resetCases() {
  demoMany(false);
  setTrouble("");
  clearRefused();
  resetRules();
  resetConfig();
  for (const store of [workerStore, companyStore]) {
    const s = store.get();
    const { documentos, ...ask } = dropDoc(s);
    store.save({ ...ask, documentos: Object.fromEntries(Object.entries(documentos).filter(([d]) => !s.trocados[d])), trocados: {}, recusados: {}, verificacao: false, conta: "ativa", contaMotivo: "", termos: null, impedida: false, appMinimo: "", pedidos: s.pedidos.filter((p) => p.id !== LATE), aceite: termsNow({}, store === companyStore ? "empresa" : "autonomo").version, aceites: [], chamados: s.chamados.filter((c) => c.tipo !== REVIEW) });
  }
  demoClasses(""); demoWorkCard(""); if (workerStore.get().camiseta?.estado === "recusada") demoShirtRefused(false); if (!workerStore.get().camisetaEm) demoNoShirt(false);
  demoTips(false); demoCommunity(""); demoReviewAnswers(false); demoAnswers(false);
  companyCases(companyStore, companyStore.get())[0].set(false);
  companyStore.save({ semProcuracao: null, encerramentoPedidoEm: "", quem: companyStore.get().gestores.find((g) => g.papel === "dono")?.id || companyStore.defaults.quem });
}
