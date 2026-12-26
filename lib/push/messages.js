import { AVISOS, temCanal } from "@/lib/config/avisos";
import { BILLING } from "@/lib/rules";

/**
 * Avisos que chegam no aparelho mesmo com o aplicativo fechado (push).
 * Aqui fica o que cada um diz, para onde leva e qual escolha da pessoa vale.
 * Serve ao servidor (enviar) e à tela (exemplos). A tela bloqueada fica à vista
 * de todos: nunca pôr valor em dinheiro, documento ou código de entrada.
 *
 * rule:   chave em Configurações; sem ela, o aviso sempre vai (muda o dia da pessoa)
 * urgent: passa pelo "Não perturbe" e acorda o aparelho
 * sem make: o texto vem do sino (lib/push/auto.js)
 * tag:    o novo troca o antigo do mesmo assunto, em vez de empilhar
 */
const MESSAGES = {
  autonomo: {
    abriu: { urgent: true, make: (d) => ({ title: "Abriu um lugar", body: `${d.role}, ${d.when}. É de quem reservar primeiro.`, path: "/missoes", action: "Ver missão" }) },
    presenca: { rule: "lembrete", urgent: true, make: (d) => ({ title: "Confirme sua presença", body: `${d.role}, ${d.when}. Sem isso, o lugar é liberado.`, path: "", action: "Confirmar" }) },
    lembrete: { rule: "lembrete", urgent: true, make: (d) => ({ title: `Sua missão começa em ${d.left}`, body: `${d.role}, ${d.place}.`, path: "", action: "Ver missão" }) },
    cancelada: { urgent: true, make: (d) => ({ title: "A loja cancelou a missão", body: `${d.role}, ${d.when}. Veja outras missões.`, path: "/missoes", action: "Ver missões" }) },
    maisTempo: { urgent: true, make: (d) => ({ title: "A loja pediu mais tempo", body: `${d.role}. Você decide se fica.`, path: "", action: "Responder" }) },
    responder: { make: (d) => ({ title: "A loja informou outro horário", body: `${d.role}, ${d.when}. Aceite ou peça revisão.`, path: "/missoes", action: "Responder" }) },
    horas: { rule: "pagamentos", make: (d) => ({ title: "A loja confirmou suas horas", body: `${d.role}, ${d.when}. Entra no próximo Pix.`, path: "/ganhos", action: "Ver ganhos" }) },
    pix: { rule: "pagamentos", make: () => ({ title: "Seu Pix foi enviado", body: "Toque para ver o que entrou nele.", path: "/ganhos", action: "Ver ganhos" }) },
    antecipacao: { rule: "pagamentos", make: () => ({ title: "Sua antecipação foi paga", body: "O Pix já saiu. Toque para ver as missões dele.", path: "/ganhos", action: "Ver ganhos" }) },
    pixVoltou: { urgent: true, make: () => ({ title: "O Pix voltou", body: "Confira a sua chave Pix em Ganhos. O valor não se perdeu.", path: "/ganhos", action: "Conferir a chave" }) },
    suspensao: { urgent: true, make: (d) => ({ title: "Suas reservas estão suspensas", body: `${d.why || "Faltou confirmar a presença."} Você volta a reservar em ${d.until || "26/12, às 14h30"}.`, path: "/pausa", action: "Ver a suspensão" }) },
    evento: { urgent: true },
    perto: { rule: "perto", make: (d) => ({ title: "Missão perto de você", body: `${d.role}, ${d.when}.`, path: "/missoes", action: "Ver missão" }) },
  },
  empresa: {
    vagas: { rule: "vagas", urgent: true, make: (d) => ({ title: "Ainda falta gente", body: `${d.role}, ${d.unit}. ${d.when}.`, path: "/missoes", action: "Ver missão" }) },
    evento: { urgent: true },
    desistiu: { rule: "vagas", urgent: true, make: (d) => ({ title: "Um lugar ficou livre", body: `${d.role}, ${d.unit}. ${d.when}.`, path: "/missoes", action: "Ver missão" }) },
    chegou: { rule: "chegadas", make: (d) => ({ title: `${d.name} chegou`, body: `${d.role}, ${d.unit}.`, path: "", action: "Ver equipe" }) },
    horas: { rule: "horas", make: (d) => ({ title: "Horas para confirmar", body: `${d.role}, ${d.unit}. A missão terminou.`, path: "/missoes", action: "Conferir" }) },
    fatura: { rule: "faturas", make: () => ({ title: "Fatura em aberto", body: "Toque para ver e pagar.", path: "/faturas", action: "Ver fatura" }) },
    limite: { rule: "faturas", make: () => ({ title: "Perto do limite do mês", body: "Toque para ver os gastos, com as reservas.", path: "/faturas", action: "Ver gastos" }) },
    recarga: { make: () => ({ title: "Saldo adicionado", body: "A recarga foi confirmada e já pode ser usada.", path: "/faturas?aba=saldo", action: "Ver saldo" }) },
    saldoBaixo: { rule: "faturas", make: (d) => ({ title: "Saldo baixo", body: `Unidade ${d.unit}. Recarregue para continuar publicando.`, path: "/faturas?aba=saldo", action: "Recarregar" }) },
  },
};
export default MESSAGES;

const DAY = { role: "Operador de caixa", when: "amanhã, 14h às 18h", place: "Mercado Modelo", unit: "Centro", name: "Caio", left: "3 horas" };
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

/**
 * Mensagem no formato que o iPhone novo entende sem ajuda (Declarative Web Push)
 * e que nos outros aparelhos é lida por pwa/worker.js.
 */
export function compose(area, kind, { origin, badge, data = DAY, mission = "", test = false }) {
  const { urgent, make } = MESSAGES[area][kind];
  const { title, body, path, action } = make(data);
  return {
    web_push: 8030,
    notification: { title, body: test ? `${body} (Teste)` : body, lang: "pt-BR", dir: "ltr", tag: `${area}-${kind}${mission && `-${mission}`}`, navigate: `${origin}/${area}${path}${mission && path === "/missoes" ? `?missao=${encodeURIComponent(mission)}` : ""}`, silent: false, ...(badge > 0 && { app_badge: String(badge) }) },
    ponto: { action, urgent: !!urgent },
  };
}
