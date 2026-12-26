/** Suporte, pedidos sobre os dados, novidades e o texto da conta bloqueada: os valores iniciais, no formato de GET /v1/config. Iguais aos da API. */
export const AJUDA = {
  suporte: {
    assuntos: {
      autonomo: { suporte: ["Pagamento", "Cadastro", "Aplicativo", "Outro assunto"], problema: ["Horas erradas", "Falta de segurança", "Fui maltratado", "A loja cancelou"] },
      empresa: { suporte: ["Pagamento", "Cadastro", "Aplicativo", "Outro assunto"], problema: ["Ninguém reservou", "A pessoa não veio", "Horas erradas", "Conduta ou segurança"] },
    },
    situacoes: { enviado: "Enviado", atendimento: "Em atendimento", respondido: "Respondido", encerrado: "Encerrado" },
  },
  /** tile: a frase do cartão; sem ela, o pedido só aparece na folha. Só os ligados. */
  lgpd: {
    pedidos: [
      { id: "acesso", name: "Saber o que vocês têm" },
      { id: "partilha", name: "Saber com quem compartilham", tile: "A lista de empresas que recebem algum dado seu.", icon: "user" },
      { id: "apagar", name: "Apagar o que não é preciso", tile: "Dados que não fazem mais falta para o serviço.", icon: "close" },
      { id: "levar", name: "Levar para outro serviço", tile: "Seus dados em um formato que outro sistema lê.", icon: "arrow" },
      { id: "revisao", name: "Rever uma decisão automática", tile: "Uma pessoa confere o que o sistema decidiu.", icon: "turn" },
      { id: "correcao", name: "Corrigir algo que não consigo mudar" },
    ],
  },
  novidades: {
    versao: "0.1.0",
    autonomo: ["Início com a missão do momento e a sua semana.", "Check-in e check-out com o código da loja.", "Menu do seu jeito, no computador e no celular.", "Preferências que escolhem quais missões aparecem.", "Pedidos de suporte com conversa e situação."],
    empresa: ["Linha do dia com cada missão no próprio horário.", "Horas confirmadas de toda a equipe em um toque.", "Unidades e gestores em um lugar só.", "Limite de gasto por mês.", "Pedidos de suporte com conversa e situação."],
  },
  /** Com a API, o texto vem pronto em `contaBloqueio`. Estes são os da demonstração. */
  bloqueio: {
    divida: "A conta está bloqueada. Para voltar a publicar, pague as faturas vencidas.",
    equipe: "A conta está bloqueada. {motivo} Para voltar a publicar, fale com o suporte.",
    motivo: "Motivo: {texto}",
    vencida: "Também há fatura vencida em aberto.",
  },
};
const ICONES = new Set(["user", "close", "arrow", "turn", "doc"]);

export function arrumarAjuda(v, texto) {
  const nomes = (l, base) => { const boa = Array.isArray(l) ? l.map(texto).filter(Boolean) : []; return boa.length ? boa : base; };
  const palavras = (o, base) => Object.fromEntries(Object.entries(base).map(([k, t]) => [k, texto(o?.[k]) || t]));
  const { suporte, lgpd, novidades, bloqueio } = AJUDA;
  const pedidos = Array.isArray(v?.lgpd?.pedidos) ? v.lgpd.pedidos.flatMap((p) => (texto(p?.id) && texto(p.name) ? [{ id: p.id, name: texto(p.name), ...(texto(p.tile) && { tile: texto(p.tile), icon: ICONES.has(p.icon) ? p.icon : "doc" }) }] : [])) : [];
  return {
    suporte: {
      assuntos: Object.fromEntries(Object.entries(suporte.assuntos).map(([area, a]) => [area, Object.fromEntries(Object.entries(a).map(([k, l]) => [k, nomes(v?.suporte?.assuntos?.[area]?.[k], l)]))])),
      situacoes: palavras(v?.suporte?.situacoes, suporte.situacoes),
    },
    lgpd: { pedidos: pedidos.length ? pedidos : lgpd.pedidos },
    novidades: { versao: texto(v?.novidades?.versao) || novidades.versao, autonomo: nomes(v?.novidades?.autonomo, novidades.autonomo), empresa: nomes(v?.novidades?.empresa, novidades.empresa) },
    bloqueio: palavras(v?.bloqueio, bloqueio),
  };
}
