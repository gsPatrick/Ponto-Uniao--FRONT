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
    cancelada: { urgent: true, make: (d) => ({ title: "A loja cancelou a missão", body: `${d.role}, ${d.when}. Veja outras vagas.`, path: "/missoes", action: "Ver vagas" }) },
    maisTempo: { urgent: true, make: (d) => ({ title: "A loja pediu mais tempo", body: `${d.role}. Você decide se fica.`, path: "", action: "Responder" }) },
    responder: { make: (d) => ({ title: "A loja informou outro horário", body: `${d.role}, ${d.when}. Aceite ou peça revisão.`, path: "/missoes", action: "Responder" }) },
    horas: { rule: "pagamentos", make: (d) => ({ title: "A loja confirmou suas horas", body: `${d.role}, ${d.when}. Entra no próximo Pix.`, path: "/ganhos", action: "Ver ganhos" }) },
    pix: { rule: "pagamentos", make: () => ({ title: "Seu Pix foi enviado", body: "Toque para ver o que entrou nele.", path: "/ganhos", action: "Ver ganhos" }) },
    evento: { urgent: true },
    perto: { rule: "perto", make: (d) => ({ title: "Vaga perto de você", body: `${d.role}, ${d.when}.`, path: "/missoes", action: "Ver vaga" }) },
  },
  empresa: {
    vagas: { rule: "vagas", urgent: true, make: (d) => ({ title: "Ainda falta gente", body: `${d.role}, ${d.unit}. ${d.when}.`, path: "/missoes", action: "Ver missão" }) },
    evento: { urgent: true },
    desistiu: { rule: "vagas", urgent: true, make: (d) => ({ title: "Um lugar ficou livre", body: `${d.role}, ${d.unit}. ${d.when}.`, path: "/missoes", action: "Ver missão" }) },
    chegou: { rule: "chegadas", make: (d) => ({ title: `${d.name} chegou`, body: `${d.role}, ${d.unit}.`, path: "", action: "Ver equipe" }) },
    horas: { rule: "horas", make: (d) => ({ title: "Horas para confirmar", body: `${d.role}, ${d.unit}. A missão terminou.`, path: "/missoes", action: "Conferir" }) },
    fatura: { rule: "faturas", make: () => ({ title: "Fatura em aberto", body: "Toque para ver e pagar.", path: "/faturas", action: "Ver fatura" }) },
  },
};
export default MESSAGES;

const DAY = { role: "Caixa", when: "amanhã, 14h às 18h", place: "Mercado Modelo", unit: "Centro", name: "Caio", left: "3 horas" };
/** Exemplos do botão de teste, na ordem em que são enviados. */
export const SAMPLES = { autonomo: ["presenca", "abriu", "horas", "pix"], empresa: ["chegou", "vagas", "horas", "fatura"] };

/** Dentro do "Não perturbe"? A faixa pode virar a noite (22 às 7). hour é a hora local da pessoa. */
export const quiet = (s, hour) => { const from = Number(s.silencioDe), to = Number(s.silencioAte); return !!s.silencio && (from <= to ? hour >= from && hour < to : hour >= from || hour < to); };

/** Este aviso pode ir para esta pessoa agora? */
export function allowed(area, kind, settings, hour) {
  const m = MESSAGES[area]?.[kind];
  return !!m && !!settings.canalCelular && (!m.rule || !!settings[m.rule]) && (!!m.urgent || !quiet(settings, hour));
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
