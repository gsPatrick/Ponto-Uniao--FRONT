/** Conta Efí: as contas e as frases da página. Regras de tela, sem dados. */
import { brl } from "@/lib/themes";

const cents = (n) => Math.round(n * 100) / 100;
/**
 * A conta da conferência, linha a linha, e a frase que resume. x: o que GET /gateway/conferencia devolve.
 * O que ainda está saindo já faz parte do que é das pessoas, e pode ou não ter deixado o saldo: por isso entra só quando falta.
 */
export function balanceOf(x) {
  if (x.falta > 0) return { ok: false, title: `Faltam ${brl(x.falta)} na conta`, say: "O que está na Efí não cobre o que é das empresas e das pessoas. Mande esse valor para a conta. Os Pix das pessoas continuam, e a sua comissão espera.",
    rows: [["Das empresas e das pessoas", x.devido], x.emVoo > 0 && ["Pix que já estão saindo", x.emVoo, "−"], ["Na conta da Efí", x.naConta, "−"], ["Falta na conta", x.falta]].filter(Boolean) };
  const held = x.bloqueado?.total || 0, left = cents(x.naConta - held - x.devido - x.reserva);
  return { ok: true, title: "Tudo certo com o dinheiro", say: left < 0 ? (held > 0 ? "O saldo cobre as empresas e as pessoas, mas uma parte está bloqueada." : "O que é das empresas e das pessoas está coberto, mas a reserva está incompleta.") : "O que está na Efí cobre o que é das empresas, das pessoas e a reserva.",
    rows: [["Na conta da Efí", x.naConta], held > 0 && ["Bloqueado pela Efí", held, "−"], ["Das empresas e das pessoas", x.devido, "−"], ["Reserva", x.reserva, "−"], left < 0 ? [held > 0 ? "Falta para cobrir tudo" : "Falta para a reserva", -left] : ["Sobra", left]].filter(Boolean) };
}
/** O que a Efí prendeu, e o que fazer. Vazio quando não há nada. */
export function heldText({ bloqueado: b } = {}) {
  if (!(b?.total > 0)) return "";
  const why = [b.contestacao > 0 && `${brl(b.contestacao)} porque alguém contestou um Pix`, b.judicial > 0 && `${brl(b.judicial)} por ordem da Justiça`].filter(Boolean);
  return `A Efí bloqueou ${why.length ? why.join(" e ") : brl(b.total)}. Este dinheiro não pode ser usado agora.${b.contestacao > 0 ? " Veja o prazo e responda à contestação no site da Efí." : ""}`;
}
/** A conta do saldo antigo: quanto falta mandar, ou quanto continua livre depois de passar. */
export const passRows = (x) => (x.falta > 0 ? [["Saldo antigo", x.total], ["Livre na conta Efí", x.livreNaConta, "−"], ["Falta mandar", x.falta]] : [["Livre na conta Efí", x.livreNaConta], ["Saldo antigo", x.total, "−"], ["Continua livre", cents(x.livreNaConta - x.total)]]);
/** Por que um grupo de Pix espera: [título, o que acontece]. */
const WAITS = {
  fila: ["Na fila", "Saem sozinhos, um de cada vez."], limite: ["Esperando a Efí aceitar", "Tenta de novo sozinho. Se repetir, peça mais limite à Efí."], recusa: ["A Efí recusou", "O sistema tenta de novo por último. Você também pode pagar à mão."],
  chave: ["Chave trocada há pouco", "Confira a chave com a pessoa e libere."], equipe: ["Para você pagar à mão", "Você assumiu estes Pix."], saldo: ["Esperando saldo", "Saem quando houver dinheiro na conta."], acesso: ["Sem acesso à Efí", "Confira os dados da Efí em Sistema."],
};
export const waitText = (id) => WAITS[id] || ["Esperando", "O sistema tenta de novo sozinho."];
/** Os que a equipe resolve na página de Pix, e o filtro de lá. */
export const WAIT_LINK = { limite: "/admin/pix?tipo=parados", recusa: "/admin/pix?tipo=parados", chave: "/admin/pix?tipo=parados", equipe: "/admin/pix" };

/** Por que a comissão não pode sair agora, com os números da conferência. Vazio: pode pedir. A API confere de novo. */
export const shareWait = (x) => (x.falta > 0 ? "Espera a conta cobrir o que é das empresas e das pessoas." : x.devolucoes > 0 ? "Espera você registrar os Pix que voltaram." : x.sobra <= 0 ? "Espera sobrar dinheiro depois da reserva." : "");
const SHARE = { enviando: "Saindo", pago: "Recebida", falhou: "Não saiu" };
/** day: "Dom, 20/12", ou "Hoje" e "Ontem", que não cabem depois de "Semana de". */
export const shareWeek = (day) => (!day ? "" : /\d/.test(day) ? `Semana de ${day}` : "Esta semana");
export const shareState = (s) => SHARE[s.situacao] || "Em andamento";

/** O que a Efí avisou e não bateu: [título, o que fazer]. O tipo vem de pagamento.problema.*, na API. */
const PROBLEMS = {
  "devolucao-maior": ["Voltou mais do que o Pix", "Veja no extrato da Efí quanto voltou e registre no Pix."], "pix-devolvido": ["Um Pix voltou", "Veja no extrato da Efí quanto voltou e registre no Pix."], "devolucao-sem-dono": ["Uma devolução sem dono", "Procure o valor no extrato da Efí. O sistema não achou de quem é."],
  "pix-sem-chave": ["Pessoa sem chave Pix", "Peça para ela cadastrar uma chave no aplicativo."], "pix-valor": ["Um Pix saiu com outro valor", "Compare com o extrato da Efí."], "pix-em-dobro": ["Pode ter saído em dobro", "Confira no extrato da Efí se a pessoa recebeu duas vezes."],
  "pix-contraditorio": ["A Efí mudou a resposta de um Pix", "Constava como pago, e depois ela disse que não. Confira no extrato."], "sem-dono": ["Dinheiro sem dono", "A Efí avisou de um valor que o sistema não reconhece. Procure no extrato."], "recarga-devolvida": ["Uma recarga foi devolvida", "Corrija o saldo da empresa em Saldos."],
  "fatura-em-dobro": ["Fatura paga duas vezes", "Fale com a empresa sobre o valor a mais."], "fatura-a-mais": ["Fatura paga a mais", "Fale com a empresa sobre a diferença."], "recarga-de-encerrada": ["Recarga de empresa encerrada", "O dinheiro entrou, mas a conta está encerrada. Fale com a empresa."], "valor-diferente": ["Recarga com outro valor", "A empresa pagou um valor diferente do pedido. Confira no extrato."],
};
export const problemText = (tipo) => PROBLEMS[tipo] || ["Um pagamento não bateu", "Compare com o extrato da Efí."];
/** O valor do problema, em reais, quando a API diz. */
export const problemValue = (d) => { const c = d?.centavos ?? d?.veio ?? d?.voltou ?? d?.sobra ?? d?.enviado; return Number.isFinite(c) && c > 0 ? c / 100 : undefined; };
/** Para onde ir resolver. */
export const problemLink = (p) => (p.detalhe?.repasse ? `/admin/pix?abrir=${encodeURIComponent(p.detalhe.repasse)}` : p.tipo === "recarga-devolvida" ? "/admin/saldos" : p.detalhe?.fatura ? "/admin/faturas" : "");
