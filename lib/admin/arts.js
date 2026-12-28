/** O desenho de cada página do admin, na mesma grade das funções: 7 por 7, X é um ponto, até 25. */
import { NEUTRAL, points } from "@/components/site/SiteRoles/roles";

const DRAWN = {
  pix: ["...X...", "..X.X..", ".X.X.X.", "X.X.X.X", ".X.X.X.", "..X.X..", "...X..."],
  feito: ["......X", ".....XX", "X...XX.", "XX.XX..", ".XXX...", "..X....", "......."],
  falhou: ["X.....X", ".X...X.", "..X.X..", "...X...", "..X.X..", ".X...X.", "X.....X"],
  espera: ["..XXX..", ".X.X.X.", "X..X..X", "X..XX.X", "X.....X", ".X...X.", "..XXX.."],
  recarga: ["...X...", "...X...", ".X.X.X.", "..XXX..", "...X...", "X.....X", "XXXXXXX"],
  saldo: ["XXXXXX.", "X.....X", "X.....X", "X...XXX", "X.....X", "XXXXXXX", "......."],
  fatura: [".XXXXX.", ".X...X.", ".X.X.X.", ".X...X.", ".X.X.X.", ".X...X.", ".X.X.X."],
  ganho: ["......X", "......X", "...X..X", "...X..X", "X..X..X", "X..X..X", "X..X..X"],
  pessoa: ["..XXX..", "..X.X..", "..XXX..", ".......", ".XXXXX.", "X.....X", "X.....X"],
  pessoas: [".XX.XX.", ".XX.XX.", ".......", "XXX.XXX", "XXX.XXX", "XXX.XXX", "......."],
  loja: [".XXXXX.", "X.X.X.X", "XXXXXXX", "X.....X", "X...X.X", "X...X.X", "......."],
  documento: [".XXXX..", ".X..XX.", ".X...X.", ".X.X.X.", ".X...X.", ".X.X.X.", ".XXXXX."],
  escudo: ["XXXXXXX", "X.....X", "X.....X", "X..X..X", ".X...X.", "..X.X..", "...X..."],
  conversa: ["XXXXXXX", "X.....X", "X.X.X.X", "X.....X", "XXXXXXX", ".XX....", ".X....."],
  estrela: ["...X...", "...X...", "XXXXXXX", ".XXXXX.", "..XXX..", ".XX.XX.", ".X...X."],
  camiseta: [".XX.XX.", "X..X..X", "X.....X", "XX...XX", ".X...X.", ".X...X.", ".XXXXX."],
  ideia: ["..XXX..", ".X...X.", ".X...X.", ".X...X.", "..X.X..", "..XXX..", "...X..."],
  livro: ["XXX.XXX", "X..X..X", "X..X..X", "X..X..X", "X..X..X", "XXX.XXX", "...X..."],
  lista: ["X.XXXXX", ".......", "X.XXXXX", ".......", "X.XXXXX", ".......", "X.XXXXX"],
  cadeado: ["..XXX..", ".X...X.", ".X...X.", "XXXXXXX", "X.....X", "X..X..X", ".XXXXX."],
  embalagem: ["XXXXXXX", "X..X..X", "X..X..X", "X.....X", "X.....X", "XXXXXXX", "......."],
  carga: [".......", "XXXX...", "X..XXX.", "X..X..X", "XXXXXXX", ".X...X.", "......."],
  pergunta: ["..XXX..", ".X...X.", ".....X.", "...XX..", "...X...", ".......", "...X..."],
  dia: [".X...X.", "XXXXXXX", "X.....X", "X.X.X.X", "X.....X", "XXXXXXX", "......."],
  balanca: ["...X...", "XXXXXXX", ".X.X.X.", "X.XXX.X", "...X...", "...X...", "..XXX.."],
};
const ART = Object.fromEntries(Object.entries(DRAWN).map(([id, rows]) => [id, points(rows)]));
export const artOf = (id) => ART[id] ?? NEUTRAL.points;
/** O desenho que a página usa quando ninguém escolhe outro. */
const PAGE = {
  cadastros: "pessoa", documentos: "documento", verificacao: "escudo", missoes: "dia", decidir: "balanca", suporte: "conversa", notas: "estrela", camisetas: "camiseta",
  pix: "pix", retidos: "cadeado", contestacoes: "pergunta", recargas: "recarga", saldos: "saldo", faturas: "fatura", relatorios: "documento", ganho: "ganho", efi: "ganho", uso: "ganho", pessoas: "pessoas", empresas: "loja", cursos: "livro", comunidade: "u", dicas: "ideia", registro: "lista",
};
export const pageArt = (path) => PAGE[path?.split("/").filter(Boolean).at(-1)] ?? "u";
