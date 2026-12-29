/**
 * Cursos do aplicativo, dicas da equipe e seguro: o que a equipe troca em Sistema e as pessoas leem. Iguais aos da API (cursos.js, dicas.js e seguro.js,
 * em src/config/conteudo), com um teste que acusa a diferença. As telas não leem daqui: use useConfig().apoio ou configNow().apoio.
 */
import { tidyLessons } from "@/lib/lessons";
import { tidyWay } from "@/lib/training";

/** Um curso para cada função, porque a loja pode pedir qualquer um na missão, e dois que servem para todas. */
const CURSOS = [
  { id: "caixa", name: "Operador de caixa", points: ["Confira o troco inicial com a loja antes de abrir.", "Chame a gerência em caso de cancelamento ou devolução.", "Nunca deixe o caixa aberto e sozinho."] },
  { id: "reposicao", name: "Reposição", points: ["Ponha na frente o que vence primeiro.", "Produto vencido, amassado ou aberto sai da prateleira. Entregue para a loja.", "Não deixe caixas nem carrinhos fechando o corredor."] },
  { id: "estoque", name: "Estoque", points: ["Confira a quantidade e a validade antes de guardar.", "Deixe o mais pesado embaixo e não passe da altura que a loja indicar.", "Não use empilhadeira nem equipamento parecido sem ser habilitado para isso."] },
  { id: "padaria", name: "Padaria", points: ["Lave as mãos e use touca antes de entrar.", "Não toque no pão sem luva ou pegador.", "Não use o forno nem o fatiador sem orientação da loja."] },
  { id: "hortifruti", name: "Hortifrúti", points: ["Separe o que está machucado ou passado antes de repor.", "Não jogue nem aperte: frutas e verduras estragam com o toque.", "Folha ou água no chão faz escorregar. Limpe ou avise na hora."] },
  { id: "pedidos", name: "Pedidos online", points: ["Confira produto, marca, tamanho e quantidade, item por item.", "Olhe a validade e escolha como se fosse para você.", "Faltou um item? Siga a regra da loja para trocar ou avisar o cliente."] },
  { id: "limpeza", name: "Limpeza", points: ["Nunca misture produtos de limpeza. Alguns soltam gás perigoso.", "Leia o rótulo e use as luvas que a loja oferecer.", "Sinalize o piso molhado antes de começar."] },
  { id: "acougue", name: "Açougue", minutes: 5, points: ["Higiene: prenda o cabelo, tire anéis e lave as mãos ao entrar e a cada troca de tarefa.", "Não misture carnes diferentes na mesma tábua ou faca sem lavar antes.", "Carne fica fora do frio só o tempo do preparo.", "Facas: corte sempre para longe do corpo, com a outra mão protegida.", "Faca caindo não se segura. Afaste-se e deixe cair.", "Leve a faca com a ponta para baixo e nunca a deixe dentro da pia.", "Não use serra, moedor nem fatiador. Isso é da equipe da loja."] },
  { id: "embalagem", name: "Embalagem", points: ["Confira se a etiqueta é a do produto certo, com peso e validade.", "Embalagem furada ou mal fechada volta para refazer.", "Ao usar estilete, corte para longe do corpo e recolha a lâmina."] },
  { id: "producao", name: "Produção", points: ["Siga a ordem e as medidas que a loja passar.", "Não ponha a mão em máquina ligada, nem para limpar.", "Prenda o cabelo e não use roupa solta, anéis ou pulseiras perto de máquinas."] },
  { id: "carga", name: "Carga e expedição", points: ["Dobre os joelhos e mantenha a carga perto do corpo.", "Volume pesado demais? Peça ajuda ou use o carrinho.", "Fique longe da traseira do caminhão enquanto ele manobra.", "Confira o destino de cada volume antes de carregar."] },
  { id: "atendimento", name: "Atendimento", points: ["Cumprimente antes de a pessoa perguntar.", "Não sabe a resposta? Leve até quem sabe.", "Em caso de conflito, mantenha a calma e chame a gerência."] },
  { id: "promotor", name: "Promoção de vendas", points: ["Conheça o produto antes de falar dele: preço, uso e validade da oferta.", "Não prometa o que a embalagem ou a loja não garante.", "Ouviu um não? Agradeça e deixe a pessoa seguir."] },
  { id: "inventario", name: "Inventário", points: ["Conte uma área por vez e marque o que já foi contado.", "Anote o que viu, não o que deveria ter.", "Deu diferença? Conte de novo antes de avisar a loja."] },
  { id: "precos", name: "Pesquisa de preços", points: ["Anote o preço, a marca e o tamanho exatos.", "Veja se é oferta e até quando vale.", "Fotografe só onde for permitido e sem mostrar pessoas."] },
  { id: "seguranca", name: "Segurança na loja", points: ["Use calçado fechado e antiderrapante.", "Levante peso dobrando os joelhos, com a coluna reta.", "Viu piso molhado? Sinalize e avise a loja."] },
  { id: "higiene", name: "Higiene de alimentos", minutes: 4, points: ["Prenda o cabelo e tire anéis e pulseiras.", "Lave as mãos ao trocar de tarefa.", "Separe alimentos crus dos prontos."] },
].map((t) => ({ minutes: 3, ...t }));
export const ASSUNTOS_DA_DICA = [["todas", "Todas"], ["chegada", "Chegada"], ["trabalho", "No trabalho"], ["dinheiro", "Dinheiro"], ["cuidado", "Cuidado"]];
const DICAS = [
  { id: "d1", about: "chegada", title: "Descubra a entrada antes", text: "Muitas lojas têm entrada de serviço. Veja o endereço e as instruções da missão antes de sair de casa." },
  { id: "d2", about: "trabalho", title: "Pergunte a prioridade", text: "Ao começar, pergunte o que precisa ficar pronto primeiro. Evita refazer e mostra atenção." },
  { id: "d3", about: "dinheiro", title: "Anote o transporte", text: "Em Ganhos, na aba Gastos, anote a passagem de cada missão. Fica claro quais valem mais a pena." },
  { id: "d4", about: "cuidado", title: "Água na mochila", text: "Leve uma garrafa. Em função que exige força, um gole a cada pausa faz diferença." },
  { id: "d5", about: "chegada", title: "Guarde o nome de quem recebe", text: "Saber quem procurar na chegada poupa tempo e ajuda se o código do check-in falhar." },
  { id: "d6", about: "trabalho", title: "Terminou? Avise", text: "Antes do check-out, mostre o que ficou pronto e o que faltou. A loja confere as horas mais fácil." },
  { id: "d7", about: "dinheiro", title: "Separe uma parte", text: "Você trabalha por conta própria. Guardar um pouco de cada Pix ajuda com impostos e imprevistos." },
  { id: "d8", about: "cuidado", title: "Peso é com as pernas", text: "Dobre os joelhos e mantenha a carga perto do corpo. Se for demais, peça ajuda." },
  { id: "d9", about: "chegada", title: "Celular carregado", text: "O check-in e o check-out passam por ele. Saia com bateria ou leve o carregador." },
  { id: "d10", about: "trabalho", title: "Não sabe? Pergunte", text: "Ninguém nasce sabendo onde fica cada coisa. Perguntar é mais rápido que consertar." },
  { id: "d11", about: "dinheiro", title: "Compare pela hora", text: "Duas missões com o mesmo valor podem ter tempos diferentes. Olhe quanto paga cada hora." },
  { id: "d12", about: "cuidado", title: "Descanse entre missões", text: "Duas seguidas podem cansar mais do que rendem. Em Agenda, dá para marcar dias de folga." },
];
const DEFINIR = "Exemplo, a definir";
/** {seguro_horas} vem das regras. O passo 4 é o do pedido: na área da empresa, no lugar dele vai passoEmpresa. */
const SEGURO = {
  valendo: false,
  aviso: "Ainda não está valendo. Nenhum seguro foi contratado.",
  cobre: ["Acidente dentro da loja, durante a missão.", "Acidente no caminho de ida ou de volta.", "{seguro_horas}"],
  naoCobre: ["Missão cancelada ou que você não reservou.", "Desvio do caminho para resolver outra coisa.", "Doença que não veio de um acidente.", "Celular, roupa e outros objetos."],
  passos: [
    "Cuide de você primeiro. Se for grave, ligue 192.", "Avise quem é responsável na loja, ou peça para alguém avisar.", "Guarde fotos, nomes de quem viu e os papéis do atendimento.",
    "Registre o pedido aqui e conte o que aconteceu.", "A seguradora analisa e responde. O prazo ainda será definido.",
  ],
  passoEmpresa: "A pessoa registra o pedido no aplicativo dela.",
  dados: [["Seguradora", DEFINIR], ["Valores", DEFINIR], ["Contato", DEFINIR]],
  imagem: "",
  nota: "As regras acima são um exemplo. Vale o que estiver no contrato do seguro, quando ele existir.",
};
export const PASSO_DO_PEDIDO = 3;
/** Na demonstração, a imagem fica neste aparelho. Na API, é o código do arquivo, e só abre para quem entrou. Qualquer outra coisa vira vazio. */
const AQUI = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/, CODIGO = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** O endereço da imagem do seguro para quem está olhando: "autonomo", "empresa" ou "admin". */
export const coverSrc = (imagem, area) => (!CODIGO.test(imagem) ? imagem : area === "admin" ? `/api/v1/equipe/seguro/imagem/${imagem}` : `/api/v1/seguro/imagem/${area}/${imagem}`);
export const APOIO = { cursos: CURSOS, dicas: DICAS, seguro: SEGURO };

/** O que falta ou veio quebrado volta ao inicial. Curso que já existe nunca some: a missão que pede ele ficaria presa. */
export function arrumarApoio(v, texto) {
  const lista = (l) => (Array.isArray(l) ? l.map(texto).filter(Boolean) : []), itens = (l, bom) => (Array.isArray(l) ? l.filter((x) => x && texto(x.id) && bom(x)) : []);
  const cursos = itens(v?.cursos, (c) => texto(c.name) && (c.way === "presencial" || lista(c.points).length || tidyLessons(c.lessons, texto).length)).map((c) => ({ id: texto(c.id), name: texto(c.name), minutes: Number.isInteger(c.minutes) && c.minutes > 0 ? c.minutes : 3, points: lista(c.points), ...tidyWay(c), ...(tidyLessons(c.lessons, texto).length && { lessons: tidyLessons(c.lessons, texto) }) }));
  const dicas = itens(v?.dicas, (d) => ASSUNTOS_DA_DICA.slice(1).some(([a]) => a === d.about) && texto(d.title) && texto(d.text)).map((d) => ({ id: texto(d.id), about: d.about, title: texto(d.title), text: texto(d.text) }));
  const s = v?.seguro ?? {}, frase = (k) => texto(s[k]) || SEGURO[k], linhas = (k) => (lista(s[k]).length ? lista(s[k]) : SEGURO[k]), solta = (k) => (typeof s[k] === "string" ? texto(s[k]) : SEGURO[k]);
  const dados = Array.isArray(s.dados) ? s.dados.filter((p) => Array.isArray(p) && texto(p[0]) && texto(p[1])).map(([a, b]) => [texto(a), texto(b)]) : [];
  return {
    cursos: cursos.length ? [...cursos, ...CURSOS.filter((c) => !cursos.some((x) => x.id === c.id))] : CURSOS,
    dicas: dicas.length ? dicas : DICAS,
    seguro: { valendo: s.valendo === true, aviso: solta("aviso"), cobre: linhas("cobre"), naoCobre: linhas("naoCobre"), passos: linhas("passos"), passoEmpresa: frase("passoEmpresa"), dados: dados.length ? dados : SEGURO.dados, nota: solta("nota"), imagem: [AQUI, CODIGO].some((r) => r.test(s.imagem)) ? s.imagem : "" },
  };
}
