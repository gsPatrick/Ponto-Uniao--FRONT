/** O que mudou nas regras, em português, para quem usa. A empresa vê a taxa dela; o autônomo nunca. */
import { cnpjEscrito, conta, diaDaSemana, dias, horas, lista, missoes, numero, porcento, reais, suspensao } from "./escrever.js";
import { CITADAS } from "./frases.js";

const T = ["autonomo", "empresa"], A = ["autonomo"], E = ["empresa"];
/** regra: [quem vê, nome, como escrever o valor] */
export const NOMES = {
  BOOK_AHEAD: [T, "Dias à frente para reservar", dias],
  ROW_MAX: [T, "Máximo de missões seguidas", (n) => (n ? missoes(n) : "sem limite")],
  ROW_REST: [T, "Pausa que recomeça a conta", dias],
  ROW_SCOPE: [T, "Onde as missões seguidas contam", (v) => (v === "empresa" ? "na empresa inteira" : "em cada unidade")],
  CONFIRM_FROM: [T, "Confirmação abre antes do início", horas],
  CONFIRM_UNTIL: [T, "Confirmação fecha antes do início", horas],
  PAUSE_UNCONFIRMED: [T, "Suspensão de quem não confirma", (n) => (n ? horas(n) : "nenhuma")],
  CANCEL_UNTIL: [T, "Cancelar sem falta, antes do início", (n) => (n ? horas(n) : "até a hora")],
  PAUSE_DAYS: [T, "Suspensão por falta", (l) => lista(l.map(suspensao))],
  ABSENCE_WINDOW: [T, "Tempo em que as faltas somam", dias],
  SHIRT_REQUIRED: [T, "Camiseta obrigatória para começar", (v) => (v ? "sim" : "não")],
  SHIRT_TO_BOOK: [T, "Camiseta obrigatória para reservar", (v) => (v ? "sim" : "não")],
  SHIRT_PRICE: [A, "Valor da camiseta", (n) => (n ? reais(n) : "de graça")],
  SHIRT_DELIVERY: [A, "Entrega da camiseta", (n) => (n ? reais(n) : "sem taxa")],
  SHIRT_DAYS_FROM: [A, "Prazo mínimo da camiseta", dias],
  SHIRT_DAYS_TO: [A, "Prazo máximo da camiseta", dias],
  PLACE: [A, "Localização durante a missão", (v) => (v ? "ligada" : "desligada")],
  PLACE_REQUIRED: [A, "Localização obrigatória no check-in", (v) => (v ? "sim" : "não")],
  PLACE_KEEP: [A, "Guarda da localização", dias],
  PAUSE_NO_ADVANCE: [T, "Suspensão por falta trava a antecipação", (v) => (v ? "sim" : "não")],
  UNDO_ABSENCE: [E, "Prazo para a loja desfazer uma falta", (n) => (n ? horas(n) : "só pelo suporte")],
  CHECKIN_FROM: [T, "Entrada abre antes do início", (n) => (n ? horas(n) : "só na hora")],
  CHECKOUT_UNTIL: [T, "Saída fecha depois do fim", horas],
  TOLERANCE: [T, "Diferença que não muda o valor", (n) => (n ? horas(n) : "nenhuma")],
  EXTRA_MAX: [T, "Máximo de hora extra", horas],
  FIRST_SCORE: [A, "Pontuação de quem começa", (n) => conta(n, "ponto", "pontos")],
  NEAR_KM: [A, "Distância do aviso de missão perto", (n) => `${n} km`],
  PAYOUT_DAY: [A, "Dia do repasse", (n) => diaDaSemana(n).nome],
  PAYOUT_HOLIDAY: [A, "Pix em feriado", (v) => ({ antes: "no dia útil anterior", manter: "no mesmo dia" })[v] ?? "no próximo dia útil"],
  ADVANCE_FEE: [A, "Taxa para antecipar", (n) => (n ? porcento(n) : "sem taxa")],
  ADVANCE_UNTIL: [A, "Hora-limite do Pix antecipado", (n) => `${n}h`],
  ADVANCE_DAYS: [A, "Prazo do Pix antecipado", (n) => (n ? conta(n, "dia útil", "dias úteis") : "no mesmo dia útil")],
  PROOF_DAYS: [A, "Análise da carteira de trabalho", (n) => `${horas(n * 24)} úteis`],
  COMPANY_FEE: [E, "Taxa do Ponto União", (n) => (n ? porcento(n) : "sem taxa")],
  ADVANCE: [A, "Antecipar o Pix", (v) => (v ? "ligado" : "desligado")],
  COURSES: [T, "Cursos", (v) => (v ? "ligados" : "desligados")],
  FEE_FROM: [E, "De onde sai a taxa", (v) => (v === "desconto_trabalhador" ? "do valor da pessoa" : "por cima do valor da pessoa")],
  BILLING: [E, "Como a empresa paga", (v) => (v ? "fatura ou saldo" : "saldo, antes")],
  TOPUP_MIN: [E, "Recarga mínima", reais],
  TOPUP_DAYS: [E, "Prazo para pagar a recarga", dias],
  TOPUP_PROOF: [E, "Comprovante na recarga", (v) => (v ? "obrigatório" : "opcional")],
  TOPUP_MAX: [E, "Recarga máxima", reais],
  RATE_KIND: [E, "Quem decide o valor da hora", (v) => ({ fixo: "a tabela da função", minimo: "a empresa, a partir da tabela", sugerido: "a empresa" })[v]],
  RATE_MIN: [E, "Piso do valor da hora", (n) => (n ? reais(n) : "sem piso")],
  RATE_MAX: [E, "Teto do valor da hora", (n) => (n ? reais(n) : "sem teto")],
  BONUS: [E, "Adicionais por hora", (l) => lista(l.map((n) => (n ? porcento(n) : "sem adicional")))],
  MIN_RATING: [E, "Notas mínimas para escolher", (l) => lista(l.map((n) => (n ? numero(n) : "qualquer nota")))],
  HOURS_MIN: [E, "Menor missão", horas],
  HOURS_MAX: [E, "Maior missão", horas],
  SEATS_MAX: [E, "Máximo de lugares", (n) => conta(n, "lugar", "lugares")],
  INVITE_DAYS: [E, "Validade do convite de gestor", dias],
  ACCESS_KEEP: [T, "Guarda dos registros de acesso", (n) => conta(n, "mês", "meses")],
  PAPERS_KEEP: [T, "Guarda dos documentos, depois de excluir", (n) => (n ? conta(n, "mês", "meses") : "apagados na hora")],
  CONTRACT_KEEP: [E, "Guarda do contrato, depois de encerrar", (n) => (n ? conta(n, "mês", "meses") : "sem prazo")],
  COVER_BEFORE: [T, "Seguro, antes da missão", (n) => (n ? horas(n) : "só no início")],
  COVER_AFTER: [T, "Seguro, depois da missão", (n) => (n ? horas(n) : "só até o fim")],
  MONTHS_AHEAD: [E, "Até quando dá para publicar", (n) => `${conta(n, "mês", "meses")} à frente`],
};
/** O nome da taxa vem do painel; sem ele, vale o inicial. */
const nomeDe = (regra, taxa) => (regra === "COMPANY_FEE" && taxa) || NOMES[regra][1];
/**
 * O assunto das funções que não seguem a regra geral, ou false se não há nenhuma. excecoes: [{ nome, regras: { HOURS_MAX: 10 } }], com os nomes daqui.
 * Cada público vê só as regras dele: a taxa da empresa nunca chega ao autônomo. taxa: o nome que a equipe deu à taxa.
 */
export function funcoesComRegra(publico, excecoes = [], link, taxa) {
  const points = excecoes.map(({ nome, regras }) => [nome, Object.entries(regras).filter(([regra]) => NOMES[regra]?.[0].includes(publico)).map(([regra, v]) => `${nomeDe(regra, taxa)}: ${NOMES[regra][2](v)}.`).join(" ")]).filter(([, texto]) => texto);
  return points.length > 0 && { id: "por-funcao", title: "Regras por função", lead: "Algumas funções têm regras próprias. Nelas, vale o que está aqui.", words: "exceção função diferente própria valor hora",
    art: { kind: "escolha", ways: ["Regra da função", "Regra geral"], end: "A da função vem primeiro" }, points, link };
}
/**
 * versoes: [{ versao, em, mudou: [{ regra, antes, depois }] }], da mais nova à mais antiga, com os nomes daqui.
 * Devolve só as que mudaram algo para este público: [{ versao, em, itens: [{ nome, antes, depois }] }]. taxa: o nome que a equipe deu à taxa.
 */
export const mudancasDe = (publico, versoes, taxa) => versoes
  .map(({ versao, em, mudou }) => ({ versao, em, itens: mudou.filter((m) => NOMES[m.regra]?.[0].includes(publico)).map(({ regra, antes, depois }) => { const [, , escreve] = NOMES[regra]; return { regra, nome: nomeDe(regra, taxa), antes: escreve(antes), depois: escreve(depois) }; }) }))
  .filter((v) => v.itens.length);
/**
 * O resumo dos termos: regras citadas que mudaram, com o valor de antes da primeira troca e o de agora. O que voltou a ser igual sai.
 * Cada público vê as suas. Os termos são os mesmos para os dois: se só mudou regra do outro, ela aparece, porque é ela que pede o aceite.
 */
export function mudancasLegais(publico, versoes) {
  const juntas = new Map();
  for (const { mudou } of versoes.toSorted((a, b) => a.versao - b.versao)) for (const m of mudou) if (CITADAS.includes(m.regra)) juntas.set(m.regra, { antes: juntas.has(m.regra) ? juntas.get(m.regra).antes : m.antes, depois: m.depois });
  const todas = [...juntas].filter(([, m]) => JSON.stringify(m.antes) !== JSON.stringify(m.depois)), dele = todas.filter(([regra]) => NOMES[regra][0].includes(publico));
  return (dele.length ? dele : todas).map(([regra, m]) => { const [, nome, escreve] = NOMES[regra]; return [nome, antesAgora({ antes: escreve(m.antes), depois: escreve(m.depois) })]; });
}
const dono = ({ razao, cnpj }) => [razao || "sem razão social", cnpj ? `CNPJ ${cnpjEscrito(cnpj)}` : "sem CNPJ"].join(", ");
/** donos: [{ versao, antes: { razao, cnpj }, depois }], só das trocas de razão social e CNPJ. Uma linha só, da primeira à última. */
export function mudancaDeDono(donos) {
  const ordem = donos.toSorted((a, b) => a.versao - b.versao), [antes, depois] = [ordem[0]?.antes, ordem.at(-1)?.depois];
  if (!ordem.length || dono(antes) === dono(depois)) return [];
  return [["Quem responde pelo Ponto União", antes.razao || antes.cnpj ? antesAgora({ antes: dono(antes), depois: dono(depois) }) : `Agora está escrito: ${dono(depois)}.`]];
}
/**
 * O que mudou depois da versão que a pessoa aceitou: "0.2.4-31" já inclui o texto da 0.2, as regras até a versão 4 e a empresa até a troca 31.
 * base: versão do texto de agora. versoes: as trocas de regra. textos: o resumo do texto. Vazia ou desconhecida, `aceita` mostra tudo.
 */
export function mudancasDesde(publico, aceita, { base, versoes, textos, donos = [] }) {
  const [, texto, regra = 1, empresa = 0] = /^(\d+\.\d+)(?:\.(\d+))?(?:-(\d+))?$/.exec(aceita || "") ?? [];
  const lista = [...mudancaDeDono(donos.filter((d) => d.versao > Number(empresa))), ...mudancasLegais(publico, versoes.filter((v) => v.versao > Number(regra))), ...(texto === base ? [] : textos)];
  return lista.length ? lista : [["As regras voltaram ao que eram", "Vale o mesmo que você já tinha aceitado."]];
}
export const antesAgora = ({ antes, depois }) => `Antes: ${antes}. Agora: ${depois}.`;
