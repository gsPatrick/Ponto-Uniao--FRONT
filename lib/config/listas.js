/**
 * Motivos, opções, tamanhos de campo e camiseta: os valores iniciais, no formato de GET /v1/config. Iguais aos da API (src/config/conteudo/listas.js).
 * Os pares são [id, nome], só dos ligados. `desligados` serve para mostrar o nome a quem já tinha escolhido.
 *
 *   na tela       const { motivos, limites } = useConfig();
 *   escolher      choices(opcoes.transporte, atual, desligados.transporte)
 *   registro      nameIn(motivos.falta, id, desligados.falta)
 */
const iguais = (nomes) => nomes.map((n) => [n, n]);
const etapas = (pronta, onde) => [["pedida", "Pedida", "Dá para cancelar até aqui."], ["separada", "Separada", "A sua já tem dono."], ["pronta", pronta, onde], ["entregue", "Com você", "Use quando quiser."]];
export const LISTAS = {
  motivos: {
    acertoDeHoras: [["esqueci", "Esqueci"], ["codigo", "O código não funcionou"], ["responsavel", "Não achei o responsável"], ["celular", "Fiquei sem celular ou internet"], ["outro", "Outro motivo"]],
    entradaNegada: [["cheio", "Disseram que o lugar já foi ocupado"], ["cadastro", "Não acharam meu nome"], ["funcao", "Queriam outra função"], ["roupa", "Roupa ou documento"], ["outro", "Outro motivo"]],
    falta: [["saude", "Problema de saúde"], ["transporte", "Transporte"], ["familia", "Emergência na família"], ["loja", "A loja me dispensou"], ["erro", "Eu fui trabalhar"], ["outro", "Outro motivo"]],
    ganho: iguais(["Horas a menos", "Valor por hora errado", "Missão que falta", "Outro motivo"]),
    fatura: iguais(["Horas a mais", "A pessoa não veio", "Valor errado", "Cobrada duas vezes", "Outro"]),
    nota: iguais(["Não trabalhei neste dia", "A nota foi por engano", "O comentário não é verdade", "Fui tratado mal"]),
    notaDaLoja: iguais(["A pessoa não trabalhou neste dia", "A nota foi por engano", "O comentário não é verdade", "O comentário ofende alguém"]),
  },
  opcoes: {
    gastos: iguais(["Transporte", "Alimentação", "Uniforme", "Celular", "Outro"]),
    reserva: [["0", "Nada"], ["5", "5%"], ["10", "10%"], ["15", "15%"], ["20", "20%"], ["30", "30%"]],
    transporte: [["pe", "A pé"], ["bicicleta", "Bicicleta"], ["onibus", "Transporte público"], ["moto", "Moto"], ["carro", "Carro"]],
    experiencias: ["Atendimento", "Supermercado", "Restaurante", "Limpeza", "Estoque", "Vendas", "Eventos", "Entregas"],
    oferece: [["refeicao", "Refeição"], ["lanche", "Lanche"], ["transporte", "Ajuda de transporte"], ["estacionamento", "Estacionamento"], ["armario", "Armário"], ["uniforme", "Uniforme emprestado"]],
    segmentos: [["mercado", "Mercado"], ["atacado", "Atacado"], ["padaria", "Padaria"], ["farmacia", "Farmácia"], ["loja", "Loja"], ["outro", "Outro"]],
  },
  desligados: { falta: [], acertoDeHoras: [], entradaNegada: [], segmentos: [], transporte: [], oferece: [] },
  limites: {
    justificativa: 400, contestacaoDaNota: 400, pedidoDosDados: 500, acertoDeHoras: 400, entradaNegada: 400, contestacaoDoGanho: 400, contestacaoDaFatura: 400, mensagemDoSuporte: 800,
    apresentacao: 160, experiencias: 20, relatoDeAcidente: 500, prazoDosDados: 15,
  },
  camiseta: {
    tamanhos: ["PP", "P", "M", "G", "GG", "XG"], modos: [{ id: "retirada", name: "Retirar" }, { id: "entrega", name: "Receber em casa" }],
    etapas: { retirada: etapas("Pronta para retirar", "O local ainda será definido."), entrega: etapas("A caminho", "Vai para o seu endereço.") }, local: "",
  },
};

/** As ligadas, mais a que a pessoa já tinha: desligar um item não muda o que ela escolheu. atual: um id ou uma lista. Aceita pares ou só nomes. */
export function choices(lista, atual, desligados = []) {
  const pares = lista.map((x) => (Array.isArray(x) ? x : [x, x]));
  const falta = [atual ?? []].flat().filter((id) => id && !pares.some(([p]) => p === id));
  return [...pares, ...falta.map((id) => desligados.find(([d]) => d === id) ?? [id, id])];
}
/** O nome de um item já usado, ligado ou não. Sem nome, `senao`. */
export const nameIn = (lista, id, desligados = [], senao = "") => [...lista, ...desligados].find(([p]) => p === id)?.[1] ?? senao;

const par = (texto) => (x) => (Array.isArray(x) && texto(x[0]) && texto(x[1]) ? [x.map((v) => texto(String(v)))] : []);
const nome = (texto) => (x) => (texto(x) ? [texto(x)] : []);
/** Lista que não veio fica como no inicial. A que veio vazia também: sem motivo nenhum, a pessoa não conseguiria enviar. */
const lista = (base, v, um) => { const boa = Array.isArray(v) ? v.flatMap(um) : []; return boa.length ? boa : base; };
const todas = (base, v, texto) => Object.fromEntries(Object.entries(base).map(([k, l]) => [k, lista(l, v?.[k], Array.isArray(l[0]) ? par(texto) : nome(texto))]));

export function arrumarListas(v, texto) {
  const c = v?.camiseta, base = LISTAS.camiseta;
  return {
    motivos: todas(LISTAS.motivos, v?.motivos, texto), opcoes: todas(LISTAS.opcoes, v?.opcoes, texto),
    desligados: Object.fromEntries(Object.keys(LISTAS.desligados).map((k) => [k, Array.isArray(v?.desligados?.[k]) ? v.desligados[k].flatMap(par(texto)) : []])),
    limites: Object.fromEntries(Object.entries(LISTAS.limites).map(([k, n]) => [k, Number.isInteger(v?.limites?.[k]) && v.limites[k] > 0 ? v.limites[k] : n])),
    camiseta: {
      tamanhos: lista(base.tamanhos, c?.tamanhos, nome(texto)), modos: lista(base.modos, c?.modos, (m) => (texto(m?.id) && texto(m?.name) ? [{ id: m.id, name: texto(m.name) }] : [])),
      etapas: todas(base.etapas, c?.etapas, texto), local: /a\s+definir/i.test(c?.local) ? "" : texto(c?.local), // sem local escolhido, a tela diz com quem falar
    },
  };
}
