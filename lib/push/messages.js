import { AVISOS, temCanal } from "@/lib/config/avisos";
import { BILLING } from "@/lib/rules";

/**
 * Avisos que chegam no aparelho mesmo com o aplicativo fechado (push).
 * Aqui fica para onde cada um leva e qual escolha da pessoa vale. O que ele diz está
 * em lib/admin/textos/avisos.js, e quem junta os dois é lib/push/compose.js, no servidor.
 *
 * rule:   chave em Configurações; sem ela, o aviso sempre vai (muda o dia da pessoa)
 * urgent: passa pelo "Não perturbe" e acorda o aparelho
 * aviso:  o id do texto; sem ele, o texto vem do sino (lib/push/auto.js)
 * tag:    o novo troca o antigo do mesmo assunto, em vez de empilhar
 */
const MESSAGES = {
  autonomo: {
    abriu: { aviso: "abriu", urgent: true, path: "/missoes" }, presenca: { aviso: "presenca", rule: "lembrete", urgent: true }, lembrete: { aviso: "lembrete", rule: "lembrete", urgent: true },
    cancelada: { aviso: "missao-cancelada", urgent: true, path: "/missoes" }, maisTempo: { aviso: "mais-tempo", urgent: true }, responder: { aviso: "outro-horario", path: "/missoes" },
    horas: { aviso: "horas-confirmadas", rule: "pagamentos", path: "/ganhos" }, pix: { aviso: "pix", rule: "pagamentos", path: "/ganhos" }, antecipacao: { aviso: "antecipacao", rule: "pagamentos", path: "/ganhos" },
    pixVoltou: { aviso: "pix-voltou", urgent: true, path: "/ganhos" }, suspensao: { aviso: "suspensa-sem-confirmar", urgent: true, path: "/pausa" }, camiseta: { aviso: "camiseta-pedir", urgent: true, path: "/camiseta" }, evento: { urgent: true }, perto: { aviso: "perto", rule: "perto", path: "/missoes" },
  },
  empresa: {
    vagas: { aviso: "vagas", rule: "vagas", urgent: true, path: "/missoes" }, evento: { urgent: true }, desistiu: { aviso: "lugar-livre", rule: "vagas", urgent: true, path: "/missoes" }, chegou: { aviso: "chegou", rule: "chegadas" },
    horas: { aviso: "horas-para-confirmar", rule: "horas", path: "/missoes" }, fatura: { aviso: "fatura-fechou", rule: "faturas", path: "/faturas" }, limite: { aviso: "limite-perto", rule: "faturas", path: "/faturas" },
    recarga: { aviso: "recarga-confirmada", path: "/faturas?aba=saldo" }, saldoBaixo: { aviso: "saldo-baixo", rule: "faturas", path: "/faturas?aba=saldo" },
  },
};
export default MESSAGES;

/** Exemplos do botão de teste, na ordem em que são enviados. */
export const SAMPLES = { autonomo: ["presenca", "abriu", "horas", "pix"], empresa: ["chegou", "vagas", "horas", "recarga", "fatura"] };
/** Os que fazem sentido hoje: com saldo não há fatura, e com fatura não há recarga. */
export const samplesOf = (area) => SAMPLES[area].filter((k) => k !== (BILLING ? "recarga" : "fatura"));

/** Dentro do "Não perturbe"? A faixa pode virar a noite (22 às 7). hour é a hora local da pessoa. */
export const quiet = (s, hour) => { const from = Number(s.silencioDe), to = Number(s.silencioAte); return !!s.silencio && (from <= to ? hour >= from && hour < to : hour >= from || hour < to); };

/** Este aviso pode ir para esta pessoa agora? `avisos`: os canais que a equipe deixou, de lib/config/avisos.js. */
export function allowed(area, kind, settings, hour, avisos = AVISOS) {
  const m = MESSAGES[area]?.[kind];
  return !!m && avisos[area].canais.includes("celular") && (!m.rule || temCanal(avisos, area, m.rule, "celular")) && !!settings.canalCelular && (!m.rule || !!settings[m.rule]) && (!!m.urgent || !quiet(settings, hour));
}
