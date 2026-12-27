/** Cada desenho é uma grade de 7 por 7: X é um ponto. Até 25 pontos. */
export const GRID = 7;
export const DOTS = 25;

const ROLES = [
  { id: "caixa", name: "Operador de caixa", text: "Registrar as compras, receber e atender bem quem está na fila.",
    art: ["X......", ".XXXXXX", ".X....X", ".XXXXX.", "..X....", "..XXXX.", "..X..X."] },
  { id: "reposicao", name: "Reposição", text: "Abastecer as gôndolas, conferir a validade e deixar tudo no lugar.",
    art: ["X..X..X", "XXXXXXX", "X.....X", "X..X..X", "XXXXXXX", "X.....X", "......."] },
  { id: "estoque", name: "Estoque", text: "Receber mercadorias, conferir e organizar o depósito.",
    art: ["..XXX..", "..X.X..", "..XXX..", ".......", "XXX.XXX", "X.X.X.X", "XXX.XXX"] },
  { id: "padaria", name: "Padaria", text: "Apoiar o balcão, embalar os pães e repor a vitrine.",
    art: [".......", ".XXXXX.", "X.....X", "XX...XX", ".X...X.", ".X...X.", ".XXXXX."] },
  { id: "hortifruti", name: "Hortifrúti", text: "Escolher, pesar e arrumar frutas, legumes e verduras.",
    art: ["....X..", "...X...", ".XX.XX.", "X.....X", "X.....X", ".X...X.", "..XXX.."] },
  { id: "pedidos", name: "Pedidos online", text: "Montar as compras feitas pela internet, item por item.",
    art: ["..XXX..", ".X...X.", "XXXXXXX", "X.....X", "X.....X", "X.....X", "XXXXXXX"] },
  { id: "limpeza", name: "Limpeza", text: "Cuidar da limpeza da loja e das áreas de apoio.",
    art: ["...X...", "...X...", "...X...", "...X...", ".XXXXX.", "X.X.X.X", "X.X.X.X"] },
  { id: "acougue", name: "Açougue", text: "Apoiar o balcão, embalar e repor carnes, com higiene.",
    art: ["XX.....", "XXXX...", "XXXXX..", ".XXXXX.", "..XXX..", ".....X.", "......X"] },
  { id: "embalagem", name: "Embalagem", text: "Embalar produtos, montar kits e etiquetar.",
    art: ["XXXXXXX", "X..X..X", "X..X..X", "X.....X", "X.....X", "XXXXXXX", "......."] },
  { id: "producao", name: "Produção", text: "Apoiar a linha de produção e o preparo dos itens.",
    art: [".X...X.", "..XXX..", "XX...XX", ".X.X.X.", "XX...XX", "..XXX..", ".X...X."] },
  { id: "carga", name: "Carga e expedição", text: "Carregar, descarregar e separar volumes para a entrega.",
    art: [".......", "XXXX...", "X..XXX.", "X..X..X", "XXXXXXX", ".X...X.", "......."] },
  { id: "atendimento", name: "Atendimento", text: "Receber as pessoas, tirar dúvidas e ajudar na loja.",
    art: ["XXXXXXX", "X.....X", "X.X.X.X", "X.....X", "XXXXXXX", ".XX....", ".X....."] },
  { id: "promotor", name: "Promoção de vendas", text: "Apresentar produtos e cuidar do ponto de venda.",
    art: [".....XX", "...XX.X", "XXX...X", "X.....X", "XXX...X", ".X.XX.X", ".X...XX"] },
  { id: "inventario", name: "Inventário", text: "Contar os produtos e conferir com o sistema da loja.",
    art: ["..XXX..", "XX...XX", "X.....X", "X.XXX.X", "X.....X", "X.....X", "XXXXXXX"] },
  { id: "precos", name: "Pesquisa de preços", text: "Anotar preços e conferir as etiquetas da loja.",
    art: ["XXXX...", "X...X..", "X.X..X.", "X.....X", ".X...X.", "..X.X..", "...X..."] },
];

/** Vira uma lista de 25 posições. Quando sobra ponto, ele divide o lugar com outro. */
export const points = (art) => {
  const list = art.flatMap((row, y) => [...row].flatMap((c, x) => (c === "X" ? [[x, y]] : [])));
  return Array.from({ length: DOTS }, (_, i) => list[Math.floor((i * list.length) / DOTS)]);
};

/** O U com o ponto: para a função que ainda não tem desenho próprio. */
export const NEUTRAL = { points: points(["...X...", "..XXX..", "X..X..X", "X.....X", "X.....X", "X.....X", ".XXXXX."]) };
export default ROLES.map(({ art, ...role }) => ({ ...role, points: points(art) }));
