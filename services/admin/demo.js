/**
 * Nomes, volumes e filas de exemplo do admin. Cada assunto tem o próprio arquivo ao lado (dinheiro, cadastros, contas, missoes, cursos,
 * atendimento, comunidade, regras, conteudos, registro) e troca `sample` pelos seus itens completos. Com a API, cada um lê a própria rota.
 */
import { addDays, today } from "@/lib/missions";

const HOUR = 3600000;
const FIRST = ["Ana", "Caio", "Bruno", "Lia", "Rita", "João", "Marta", "Davi", "Elza", "Igor", "Nara", "Otto", "Paula", "Raul", "Sara", "Tiago", "Vera", "Yuri", "Célia", "Hugo"];
const LAST = ["Paiva", "Lima", "Reis", "Souza", "Campos", "Rocha", "Nunes", "Freitas", "Barros", "Dias", "Moura", "Pinto", "Ramos", "Teles", "Vidal", "Brito", "Castro", "Farias", "Gomes", "Leal"];
const SHOPS = ["Mercado Modelo", "Padaria Exemplo", "Hortifrúti da Praça", "Atacado Central", "Mercearia do Bairro", "Empório Sul"];
const LONG = "Maria Aparecida do Nascimento de Albuquerque e Vasconcelos", LONG_SHOP = "Supermercado Nossa Senhora Aparecida do Bairro Novo Horizonte";
export const personName = (i, many) => (many && i % 7 === 3 ? LONG : `${FIRST[i % 20]} ${LAST[(i + Math.floor(i / 20) * 3) % 20]}`);
export const shopName = (i, many) => (many && i % 5 === 2 ? LONG_SHOP : i < 6 ? SHOPS[i] : `${SHOPS[i % 6]} ${Math.floor(i / 6) + 1}`);
export const VOLUMES = [
  { id: "novo", name: "Primeiro dia", text: "Nenhuma empresa, nenhuma pessoa e nenhum valor." },
  { id: "poucos", name: "Primeiras semanas", text: "Uma loja, poucas pessoas e um Pix." },
  { id: "comum", name: "Dia comum", text: "Movimento de uma cidade." },
  { id: "muitos", name: "Muitos dados", text: "Todas as filas cheias, 300 Pix e valores enormes." },
];
export const volumeOf = (v) => (VOLUMES.some((x) => x.id === v) ? v : "comum");

/** De quem é cada fila, e o valor de um item quando ela tem valor. */
const SHOP = ["recargas", "faturasVencidas", "encerramentos"], VALUE = { recargas: 350, faturasVencidas: 286.4 };
const OTHERS = ["recargas", "faturasVencidas", "cadastros", "revisoes", "documentos", "carteiras", "alertas", "vinculos", "turmas", "horas", "negadas", "suspensoes", "contestacoes", "avaliacoes", "retidos", "suporte", "lgpd", "seguro", "contas", "encerramentos", "camisetas", "dicas", "comunidade"];
/** fila: [quantos, há quantas horas espera o mais antigo] */
const COUNT = {
  novo: {}, poucos: { cadastros: [2, 5], recargas: [1, 2] },
  comum: { recargas: [2, 3], faturasVencidas: [1, 72], cadastros: [6, 27], revisoes: [1, 20], vinculos: [1, 50], encerramentos: [1, 30], documentos: [3, 30], carteiras: [2, 50], alertas: [1, 4], horas: [2, 22], negadas: [1, 7], suporte: [4, 11], lgpd: [1, 260], turmas: [1, 15], camisetas: [5, 80], comunidade: [2, 6], retidos: [2, 28], contestacoes: [2, 9] },
  muitos: Object.fromEntries(OTHERS.map((id, i) => [id, [id === "recargas" ? 64 : 1 + ((i * 37) % 290), 3 + i * 41]])),
};
/** responderAte e atrasado, como vêm da API. Sem prazo, nada. */
const termOf = (h, from) => (h ? { responderAte: new Date(from + h * HOUR).toISOString(), atrasado: from + h * HOUR < Date.now() } : {});
/** Demonstração: em "muitos", estas filas chegaram com prazo ligado, em horas. Nas outras, a regra começa desligada, como na API. */
const TERM = { suporte: 48, documentos: 72, cadastros: 48 };
/** Os itens de uma fila neste volume, do mais antigo ao mais novo. `now`: quando a demonstração começou. */
export function sample(id, volume, now) {
  const many = volume === "muitos", k = OTHERS.indexOf(id), [n, hours] = COUNT[volume][id] || [0, 0], shop = SHOP.includes(id);
  return Array.from({ length: n }, (_, i) => ({
    ...termOf(many && TERM[id], now - (hours * HOUR * (n - i)) / n), id: `${id}-${i}`, nome: id === "turmas" ? (i % 2 ? "Açougue na prática" : "Caixa na prática") : shop ? shopName(i + k, many) : personName(i * 3 + k, many), empresa: shop, ...(!shop && id !== "turmas" && { conta: `p${i * 3 + k}` }), ...(id === "retidos" && { valor: 72 + (i % 5) * 16 }),
    desde: new Date(now - (hours * HOUR * (n - i)) / n).toISOString(), ...(VALUE[id] && { total: many && i === 0 ? 9999999.99 : VALUE[id] + (many ? i * 13.5 : 0) }),
    ...(id === "faturasVencidas" && { vencimento: addDays(today(), -3 - (n - 1 - i)) }),
  }));
}
