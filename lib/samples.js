/**
 * Documentos de exemplo, desenhados aqui. Não imitam o visual de nenhum documento oficial.
 * Devolve [{ name, src }], uma imagem por página.
 */
const [INK, BLUE, PALE, DOT] = ["#0b1f5c", "#0b1f5c", "#e9eefb", "#ff7a2f"];
const ENTITY = { "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" };
// O que não é letra de verdade deixaria o desenho inteiro em branco.
const safe = (t) => String(t).replace(/[\u0000-\u001f\ud800-\udfff\ufffe\uffff]/g, " ").replace(/[<>&"]/g, (c) => ENTITY[c]);
/** Largura aproximada de um texto, em pontos. */
export const widthOf = (t, size) => [...String(t)].reduce((sum, c) => sum + (/[mwMW@%]/.test(c) ? 0.92 : /[A-ZÀ-Ý]/.test(c) ? 0.72 : /[ijlt.,;:'| ]/.test(c) ? 0.32 : 0.57), 0) * size;
/** Quebra em linhas que cabem na largura. Palavra maior que a linha é partida: nada some. */
export function wrap(t, width, size) {
  const lines = [""];
  for (const word of String(t).split(/\s+/).filter(Boolean)) {
    const joined = `${lines.at(-1)} ${word}`.trim();
    if (widthOf(joined, size) <= width) { lines[lines.length - 1] = joined; continue; }
    if (lines.at(-1)) lines.push("");
    for (const c of word) { if (widthOf(lines.at(-1) + c, size) > width) lines.push(""); lines[lines.length - 1] += c; }
  }
  return lines;
}
export const text = (x, y, size, t, weight = 400, fill = INK) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}">${safe(t)}</text>`;
/** Quebra o valor em até duas linhas e diminui a letra só se ainda não couber. */
function fit(value, width) {
  for (const size of [30, 26, 22, 18, 14]) {
    const max = Math.floor(width / (size * 0.6));
    const lines = [];
    for (const word of String(value).split(" ")) {
      const last = lines.length - 1;
      if (last >= 0 && `${lines[last]} ${word}`.length <= max) lines[last] += ` ${word}`;
      else lines.push(word);
    }
    if ((lines.length === 1 || (lines.length === 2 && size < 30)) && lines.every((l) => l.length <= max)) return { size, lines };
  }
  return { size: 14, lines: wrap(value, width, 14).slice(0, 4) };
}
export const field = (x, y, label, value, width = 580) => {
  const { size, lines } = fit(value, width);
  return text(x, y, 20, label) + lines.map((l, i) => text(x, y + (lines.length > 1 ? 28 : 36) + i * (size + 2), size, l, 700)).join("");
};
const person = (x, y, w, h) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice"><rect width="100" height="125" fill="#c9d5f5"/><circle cx="50" cy="48" r="20" fill="${BLUE}"/><path d="M12 125a38 42 0 0 1 76 0z" fill="${BLUE}"/></svg>`;
const mark = (x, y, size) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 64 64"><path d="M14 24v10a18 18 0 0 0 36 0V24" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><circle cx="32" cy="18" r="9" fill="${DOT}"/></svg>`;
/** example: a marca "EXEMPLO", por cima. */
export const page = (name, w, h, body, example = true) => ({ name, src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Helvetica, Arial, sans-serif"><rect width="${w}" height="${h}" fill="#fff"/>${body}${example ? `<text x="${w / 2}" y="${h / 2 + 40}" font-size="${w / 7}" font-weight="700" fill="${DOT}" opacity=".2" text-anchor="middle" transform="rotate(-20 ${w / 2} ${h / 2})">EXEMPLO</text>` : ""}</svg>`)}` });
export const head = (w, title, size = 34) => `<rect width="${w}" height="120" fill="${BLUE}"/>${mark(36, 24, 72)}${text(130, 73, size, title, 700, "#fff")}`;

export default function samples({ id, details = [] }, name) {
  if (id === "identidade") return [
    page("Frente", 1000, 630, head(1000, "Documento de exemplo") + person(50, 170, 270, 340) + field(370, 200, "Nome", name) + field(370, 300, "Nascimento", "00/00/0000") + field(660, 300, "Validade", "10/03/2031") + field(370, 400, "Número", "•••••••00-0") + field(370, 500, "Órgão", "Demonstração")),
    page("Verso", 1000, 630, head(1000, "Verso") + field(50, 200, "Filiação", "Nome de exemplo") + field(50, 300, "Naturalidade", "Cidade de exemplo") + field(50, 400, "Emissão", "10/03/2021") + `<rect x="620" y="180" width="320" height="320" rx="24" fill="${PALE}"/>` + text(672, 350, 28, "Espaço do código", 400)),
  ];
  if (id === "selfie") return [page("Foto", 800, 1000, person(0, 0, 800, 1000))];
  if (id !== "endereco") return [page("Página 1", 800, 1100, head(800, "Documento de exemplo") + details.slice(0, 5).map(([k, v], i) => field(50, 300 + i * 100, k, v)).join("") + field(50, 200, "Empresa", name) + `<rect x="50" y="850" width="700" height="120" rx="24" fill="${PALE}"/>`)];
  return [page("Página 1", 800, 1100, head(800, "Conta de luz de exemplo") + field(50, 200, "Titular", name) + field(50, 300, "Endereço", "Rua de exemplo, 100") + field(50, 400, "Mês da conta", "Agosto de 2026") + field(450, 400, "Total", "R$ 0,00")
    + `<rect x="50" y="500" width="700" height="420" rx="24" fill="${PALE}"/>` + [120, 200, 160, 260, 220, 300].map((h, i) => `<rect x="${95 + i * 108}" y="${880 - h}" width="64" height="${h}" rx="14" fill="${BLUE}"/>`).join("") + text(50, 1000, 24, "Consumo dos últimos seis meses"))];
}
