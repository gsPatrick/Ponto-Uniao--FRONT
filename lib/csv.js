/** Células de planilha, iguais às da API (src/utils/planilha.js): ponto e vírgula, aspas dobradas e nada que a planilha leia como fórmula. */
export const cell = (v) => `"${String(v ?? "").replace(/^(?=\s*[=+@\-])/, "'").replace(/"/g, '""')}"`;
/** Número nosso, sem o apóstrofo que protege textos: assim a planilha soma os negativos. */
export const number = (n) => `"${n.toFixed(2).replace(".", ",")}"`;
/** Título de coluna: só ganha aspas se precisar. O nome da taxa vem do painel, e um ";" criaria outra coluna. */
export const heads = (names) => names.map((t) => (/[";\r\n]|^\s*[=+@-]/.test(t) ? cell(t) : t)).join(";");
