/** Pessoas e conversas de exemplo, só na demonstração. Ninguém daqui existe. `min`: há quantos minutos. `semPontos`: prefere não mostrar a soma. */
export const PEOPLE = [
  { id: "p1", nome: "Lia", lugar: "Lapa", apresentacao: "Padaria desde cedo. Café primeiro, depois o mundo.", funcoes: ["Repositor de mercadorias"], conquistas: ["Primeira missão", "Dez missões"], rosto: true },
  { id: "p2", nome: "Caio", semPontos: true, lugar: "", apresentacao: "", funcoes: [], conquistas: [], rosto: false },
  { id: "p3", nome: "Duda M.", lugar: "Vila Nova", apresentacao: "Estudo de noite e pego missão de manhã.", funcoes: ["Operador de caixa"], conquistas: ["Primeira missão", "Presença certa"], rosto: true },
  { id: "p4", nome: "Seu Neto", lugar: "Centro", apresentacao: "Trinta anos de mercado.", funcoes: ["Repositor de mercadorias", "Operador de caixa"], conquistas: ["Cem missões"], rosto: true },
];
export const POSTS = [
  { id: "x1", de: "p4", assunto: "trabalho", min: 38, texto: "Para quem vai repor pela primeira vez: o que vence antes fica na frente. Parece pouco, mas é a primeira coisa que o encarregado olha.", pontos: 17 },
  { id: "x2", de: "p1", assunto: "chegada", min: 190, texto: "Cheguei quinze minutos antes hoje e deu tempo de tomar água e achar o vestiário com calma. Recomendo.", pontos: 13 },
  { id: "x3", de: "p3", assunto: "dinheiro", min: 1500, texto: "Vocês separam quanto do Pix da semana? Estou tentando guardar uma parte e queria uma ideia.", pontos: 7 },
  { id: "x4", de: "p2", assunto: "conversa", min: 4400, texto: "Bom dia, gente. Primeira semana por aqui.", pontos: 14 },
];
export const REPLIES = [
  { id: "r1", pai: "x1", de: "p2", min: 30, texto: "Ninguém tinha me explicado isso. Valeu!", pontos: 1 }, { id: "r2", pai: "x3", de: "p4", min: 1400, texto: "Eu guardo dez de cada cem, assim que cai.", pontos: 4 },
  { id: "r3", pai: "x3", de: "p1", min: 1380, texto: "Comecei com a passagem da semana seguinte. Ajudou muito." }, { id: "r4", pai: "x4", de: "p3", min: 4300, texto: "Chega mais!", pontos: 2 },
];
/** Respostas para a publicação de exemplo da própria pessoa (z1, em services/community.js). `depois`: quantos minutos depois dela. */
export const TO_ME = [{ id: "r5", pai: "z1", de: "p3", depois: 8, texto: "Tem um por quilo bom na rua de trás." }, { id: "r6", pai: "z1", de: "p4", depois: 12, texto: "Eu levo marmita e como na praça.", pontos: 3 }];
const LONG = "Hoje aprendi que organizar a bancada antes de começar poupa metade do tempo, e que perguntar cedo evita refazer depois. ";
/** Muita gente, textos no limite e palavra sem espaço: para ver a tela no aperto. */
export const manyPosts = (max) => Array.from({ length: 24 }, (_, i) => ({
  id: `m${i}`, de: PEOPLE[i % 4].id, assunto: ["conversa", "chegada", "trabalho", "dinheiro", "cuidado"][i % 5], min: 5 + i * 97,
  texto: i === 0 ? LONG.repeat(60).slice(0, max) : i === 1 ? "Obrigad" + "o".repeat(Math.min(120, max - 8)) : `${LONG}(${i})`, pontos: i === 2 ? 0 : i === 3 ? 1 : 1638 + i,
}));
export const manyReplies = (max) => Array.from({ length: 30 }, (_, i) => ({ id: `n${i}`, pai: "m0", de: PEOPLE[(i + 1) % 4].id, min: 4, texto: i ? `Concordo com você. (${i})` : LONG.repeat(30).slice(0, max), pontos: i ? i % 3 : 1204 }));
