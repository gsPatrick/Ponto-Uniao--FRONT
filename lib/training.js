/** Como cada curso abre a função, e quem dá o treinamento. A equipe escolhe em Sistema; sem escolha, é no aplicativo e do Ponto União. Igual à API. */
export const WAYS = [["app", "No aplicativo"], ["presencial", "Presencial"], ["ambos", "Os dois"]];
export const GIVERS = [["ponto", "Ponto União"], ["empresa", "Empresa"]];
const pick = (list, id) => (list.some(([x]) => x === id) ? id : list[0][0]);
export const wayOf = (c) => pick(WAYS, c?.way);
export const giverOf = (c) => pick(GIVERS, c?.by);
export const nameOf = (list, id) => list.find(([x]) => x === id)?.[1] ?? "";
/** A carteira de trabalho aceita abre a função sem o curso? */
export const takesCard = (c) => c?.card !== false;
/** Só o que saiu do padrão entra no curso guardado: curso antigo continua igual. */
export const tidyWay = (c) => ({ ...(wayOf(c) !== "app" && { way: wayOf(c) }), ...(giverOf(c) !== "ponto" && { by: giverOf(c) }), ...(!takesCard(c) && { card: false }) });
export const inPerson = (c) => wayOf(c) !== "app";
/** No curso que pede os dois, a "aula" que marca a parte do aplicativo como pronta. */
export const APP_PART = "*";
/** Na missão, no curso que ainda falta. As frases são as da API. */
export const howTo = (c) => ({ app: "É curto e você faz aqui no aplicativo.", presencial: "É presencial. Veja as turmas em Cursos.", ambos: "Uma parte é no aplicativo e a outra é presencial. Veja em Cursos." })[wayOf(c)];
/** Na lista de funções. */
export const asksFor = (c) => ({ app: "Pede um curso curto", presencial: "Pede treinamento presencial", ambos: "Pede o curso e o treinamento presencial" })[wayOf(c)];
/** A nota embaixo das funções, conforme quantas exigem curso agora. */
export const roleNote = (roles) => { const n = roles.filter((r) => r.training).length; return !n ? "Nenhuma função exige curso agora, mas uma loja pode pedir na missão." : n === roles.length ? "Todas as funções exigem o curso antes da primeira missão." : "Só algumas funções exigem curso. Nas outras ele é opcional, mas uma loja pode pedir na missão."; };
/** Demonstração: as turmas dizem aqui se a pessoa já concluiu uma daquele curso. */
export const local = { classDone: () => false };
