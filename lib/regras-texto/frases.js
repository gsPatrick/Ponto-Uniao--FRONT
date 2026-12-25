/**
 * As partes dos termos e das dúvidas que dependem de uma regra. No texto, elas ficam entre chaves: {cancelar_ate}.
 * Assim o texto acompanha a regra que vale agora, também o que a equipe escreve no painel.
 * Frase que não se aplica fica vazia, e o parágrafo que sobrar vazio some.
 */
import { dias, diaDaSemana, entre, folga, horas, janela, lista, porcento, reais, seguidas, suspensao } from "./escrever.js";

export function frases(r) {
  const pix = diaDaSemana(r.PAYOUT_DAY);
  const rede = r.ROW_SCOPE === "empresa";
  return {
    confirmar_entre: entre(r.CONFIRM_FROM, r.CONFIRM_UNTIL),
    confirmar_de: horas(r.CONFIRM_FROM),
    confirmar_ate: horas(r.CONFIRM_UNTIL),
    sem_confirmar: r.PAUSE_UNCONFIRMED ? `Quem não confirma perde o lugar e fica ${horas(r.PAUSE_UNCONFIRMED)} sem reservar.` : "Quem não confirma perde o lugar.",
    cancelar_ate: r.CANCEL_UNTIL ? `até ${horas(r.CANCEL_UNTIL)} antes do início` : "até a hora do início",
    faltas: lista(r.PAUSE_DAYS.map(suspensao)),
    faltas_janela: janela(r.ABSENCE_WINDOW),
    tolerancia: r.TOLERANCE ? `Uma diferença de até ${horas(r.TOLERANCE)} não muda o valor.` : "Cada minuto conta para o valor.",
    hora_extra: horas(r.EXTRA_MAX),
    reservar_dias: dias(r.BOOK_AHEAD),
    seguidas: r.ROW_MAX ? `A mesma pessoa faz no máximo ${seguidas(r.ROW_MAX)} ${rede ? "na mesma empresa, somando todas as unidades dela" : "na mesma unidade"}. Depois de ${folga(r.ROW_REST)} sem missão ${rede ? "naquela empresa" : "ali"}, a conta recomeça.` : "",
    repasse: pix.todo,
    repasse_dia: pix.nome,
    antecipar: r.ADVANCE_FEE ? `Antecipar tem uma taxa, hoje de ${porcento(r.ADVANCE_FEE)}, descontada de quem antecipa.` : "Antecipar não tem taxa hoje.",
    pagar: r.BILLING ? "A empresa paga por fatura, depois das missões, ou com saldo colocado antes." : "A empresa paga antes, com saldo.",
    recarga_min: reais(r.TOPUP_MIN ?? 0),
    // Nunca o número: dúvidas e resumo dos termos saem sem login, e o autônomo não pode ver quanto a empresa paga. A empresa vê nas Regras, ao publicar e no saldo.
    ...(r.COMPANY_FEE !== undefined && { taxa: "Você vê a taxa antes de publicar." }),
  };
}
/** Preenche qualquer texto, lista ou objeto de textos. Chave que não existe fica à vista: é erro de quem escreveu. */
export function preencher(texto, f) {
  if (typeof texto === "string") {
    const pronto = texto.replace(/\{([a-z_]+)\}/g, (tudo, k) => f[k] ?? tudo).replace(/ {2,}/g, " ").trim();
    // Sobrou só a marca do advogado: a frase que ela comentava não se aplica.
    return pronto !== texto && /^\[\[[^\]]*\]\]$/.test(pronto) ? "" : pronto;
  }
  if (Array.isArray(texto)) return texto.map((t) => preencher(t, f)).filter((t) => t !== "");
  if (texto && typeof texto === "object") return Object.fromEntries(Object.entries(texto).map(([k, v]) => [k, preencher(v, f)]));
  return texto;
}
/** Regras escritas nos textos que a pessoa aceita. Mudou uma, os termos sobem de versão. A taxa da empresa fica fora: o texto diz que ela existe, não quanto é. */
export const CITADAS = ["CONFIRM_FROM", "CONFIRM_UNTIL", "PAUSE_UNCONFIRMED", "CANCEL_UNTIL", "PAUSE_DAYS", "ABSENCE_WINDOW", "TOLERANCE", "EXTRA_MAX", "BOOK_AHEAD", "ROW_MAX", "ROW_REST", "ROW_SCOPE", "PAYOUT_DAY", "ADVANCE_FEE", "BILLING"];
/** "0.2" até uma regra citada mudar; depois "0.2.4", com o número da versão das regras em que isso aconteceu. */
export const versaoLegal = (base, versoes) => {
  const ultima = Math.max(1, ...versoes.filter((v) => v.versao > 1 && v.mudou.some((m) => CITADAS.includes(m.regra))).map((v) => v.versao));
  return ultima > 1 ? `${base}.${ultima}` : base;
};
