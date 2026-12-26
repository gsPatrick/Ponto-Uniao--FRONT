/** O que a equipe fez, no formato de GET /auditoria: as ações deste aparelho e, antes delas, as do exemplo. */
import { ME, live } from "@/services/admin/store";
import { personName, shopName } from "@/services/admin/demo";
import { linkRead } from "@/services/live/ligar";

const NONE = [], HOUR = 3600000, SONIA = { id: "a2", email: "sonia@exemplo.com" };
const ACTIONS = [
  ["recarga.confirmar", "Mercado Modelo", 50000, 1], ["cadastro.aprovar", "Ana Paiva", 0, 2], ["pix.feito", "Caio Lima", 14400, 5], ["documento.recusar", "Bruno Reis", 0, 8],
  ["regras.publicar", "Limite de missões seguidas", 0, 26], ["pedido.responder", "Padaria Exemplo", 0, 30, SONIA], ["turma.marcar", "Caixa na prática", 0, 51],
  ["camiseta.etapa", "Lia Souza", 0, 53, SONIA], ["comunidade.retirar", "Hugo Leal", 0, 75, SONIA], ["saldo.adicionar", "Hortifrúti da Praça", 30000, 78], ["nota.manter", "Rita Campos", 0, 99, SONIA],
];
/** Um mês cheio, para ver a página no aperto. */
const many = () => Array.from({ length: 300 }, (_, i) => { const [acao, , centavos, , quem] = ACTIONS[i % ACTIONS.length]; return [acao, /^(recarga|saldo)/.test(acao) ? shopName(i, true) : /^(regras|turma)/.test(acao) ? ACTIONS[i % ACTIONS.length][1] : personName(i, true), centavos && centavos * (1 + (i % 9)), 1 + i * 2.3, quem]; });
const PAST = { novo: () => [], poucos: () => ACTIONS.slice(0, 2), comum: () => ACTIONS, muitos: many };
export const registroNow = linkRead("registroNow", live((s) => [...s.acoes, ...PAST[s.volume]().map(([acao, nome, centavos, h, quem = ME], i) => ({ id: `a${i}`, acao, quem, alvo: null, nome, detalhe: { ...(centavos && { centavos }), ...(/recusar|retirar/.test(acao) && { motivo: acao.startsWith("documento") ? "Foto ilegível" : "Propaganda ou venda" }) }, em: new Date(s.em - h * HOUR).toISOString() }))]), () => NONE);
export const queues = () => ({});
