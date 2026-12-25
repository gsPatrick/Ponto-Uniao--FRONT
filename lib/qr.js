/**
 * QR Code feito aqui para não depender de biblioteca. Só o que usamos:
 * CODE: códigos de entrada, em números; versão 1 (21 por 21), correção M.
 * LINK: endereço curto; versão 3 (29 por 29), correção L.
 * Segue a norma ISO/IEC 18004. Nada aqui conhece a tela.
 * data e ecc são os bytes de dados e de correção; max, quanto texto cabe.
 */
const CODE = { size: 21, data: 16, ecc: 10, level: 0, max: 34 };
const LINK = { size: 29, data: 55, ecc: 15, level: 1, max: 53 };
/** Margem clara obrigatória em volta, em módulos. Sem ela, a câmera não acha o código. */
export const QUIET = 4;

/* Aritmética do Reed-Solomon, no corpo de 256 elementos da norma. */
const EXP = [];
const LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x & 128 ? (x << 1) ^ 0x11d : x << 1; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

function correction(data, ecc) {
  let gen = [1];
  for (let i = 0; i < ecc; i++) gen = [...gen, 0].map((c, j) => c ^ mul(gen[j - 1] || 0, EXP[i]));
  const rest = [...data, ...Array(ecc).fill(0)];
  for (let i = 0; i < data.length; i++) { const lead = rest[i]; gen.forEach((g, j) => { rest[i + j] ^= mul(g, lead); }); }
  return rest.slice(data.length);
}

function bytes(text, spec) {
  const put = (n, size) => n.toString(2).padStart(size, "0");
  // Primeiro o modo (1 para números, 4 para letras) e a quantidade; depois o conteúdo.
  let bits = spec === CODE ? put(1, 4) + put(text.length, 10) : put(4, 4) + put(text.length, 8);
  if (spec === CODE) for (const part of text.match(/\d{1,3}/g)) bits += put(Number(part), part.length * 3 + 1);
  else for (const c of text) bits += put(c.charCodeAt(0), 8);
  bits += "0".repeat(Math.min(4, spec.data * 8 - bits.length));
  bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, "0");
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2));
  for (let i = 0; data.length < spec.data; i++) data.push(i % 2 ? 0x11 : 0xec);
  return [...data, ...correction(data, spec.ecc)];
}

const MASKS = [
  (y, x) => (y + x) % 2 === 0, (y) => y % 2 === 0, (y, x) => x % 3 === 0, (y, x) => (y + x) % 3 === 0,
  (y, x) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0, (y, x) => ((y * x) % 2) + ((y * x) % 3) === 0,
  (y, x) => (((y * x) % 2) + ((y * x) % 3)) % 2 === 0, (y, x) => (((y + x) % 2) + ((y * x) % 3)) % 2 === 0,
];

/** Os três cantos, as linhas de ritmo e o lugar do formato. null é onde entram os dados. */
function frame({ size: SIZE, level }) {
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  for (const [top, left] of [[0, 0], [0, SIZE - 7], [SIZE - 7, 0]]) {
    for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) {
      if (grid[top + y]?.[left + x] === undefined) continue;
      const ring = Math.max(Math.abs(y - 3), Math.abs(x - 3));
      grid[top + y][left + x] = ring !== 2 && ring < 4;
    }
  }
  for (let i = 8; i < SIZE - 8; i++) grid[6][i] = grid[i][6] = i % 2 === 0;
  if (SIZE > 21) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) grid[SIZE - 7 + y][SIZE - 7 + x] = Math.max(Math.abs(y), Math.abs(x)) !== 1; // quarto alvo, menor
  format(grid, 0, level);
  return grid;
}

/** O nível de correção (M vale 0, L vale 1) e a máscara escolhida, gravados duas vezes. */
function format(grid, mask, level) {
  const SIZE = grid.length;
  const info = (level << 3) | mask;
  let rest = info << 10;
  for (let i = 4; i >= 0; i--) if (rest & (1 << (i + 10))) rest ^= 0x537 << i;
  const bits = ((info << 10) | rest) ^ 0x5412;
  for (let i = 0; i < 15; i++) {
    const on = ((bits >> i) & 1) === 1;
    if (i < 8) grid[8][SIZE - 1 - i] = on; else grid[SIZE - 15 + i][8] = on;
    if (i < 6) grid[i][8] = on; else if (i < 8) grid[i + 1][8] = on; else if (i === 8) grid[8][7] = on; else grid[8][14 - i] = on;
  }
  grid[SIZE - 8][8] = true;
}

/** Quanto o desenho confunde a câmera: quanto menor, melhor. */
function penalty(grid) {
  const SIZE = grid.length;
  let sum = 0;
  const lines = [...grid, ...grid.map((_, x) => grid.map((row) => row[x]))].map((l) => l.map((v) => (v ? "1" : "0")).join(""));
  for (const line of lines) {
    for (const run of line.match(/0{5,}|1{5,}/g) || []) sum += run.length - 2;
    for (let i = 0; i <= SIZE - 11; i++) if (["10111010000", "00001011101"].includes(line.slice(i, i + 11))) sum += 40;
  }
  for (let y = 1; y < SIZE; y++) for (let x = 1; x < SIZE; x++) if (grid[y][x] === grid[y - 1][x] && grid[y][x] === grid[y][x - 1] && grid[y][x] === grid[y - 1][x - 1]) sum += 3;
  const dark = (grid.flat().filter(Boolean).length / (SIZE * SIZE)) * 100;
  return sum + Math.floor(Math.abs(dark - 50) / 5) * 10;
}

/** Texto → linhas de módulos; true é escuro. */
export function qrMatrix(text, spec = CODE) {
  const SIZE = spec.size;
  if (!(spec === CODE ? /^\d+$/ : /^[\x21-\x7e]+$/).test(text) || text.length > spec.max) throw new Error(`Este QR Code aceita até ${spec.max} caracteres.`);
  const bits = bytes(text, spec).flatMap((b) => Array.from({ length: 8 }, (_, i) => (b >> (7 - i)) & 1));
  const base = frame(spec);
  // Os dados sobem e descem em colunas de dois, da direita para a esquerda, pulando a linha de ritmo.
  const path = [];
  for (let right = SIZE - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let i = 0; i < SIZE; i++) for (const x of [right, right - 1]) { const y = up ? SIZE - 1 - i : i; if (base[y][x] === null) path.push([y, x]); }
  }
  const tries = MASKS.map((flip, mask) => {
    const grid = base.map((row) => [...row]);
    path.forEach(([y, x], i) => { grid[y][x] = (bits[i] === 1) !== flip(y, x); });
    format(grid, mask, spec.level);
    return grid;
  });
  return tries.reduce((best, grid) => (penalty(grid) < penalty(best) ? grid : best));
}

/** Um só traço de SVG, já com a margem. Cada faixa escura é um retângulo. */
const draw = (grid) => grid.flatMap((row, y) => row.flatMap((on, x) => {
  if (!on || row[x - 1]) return [];
  const end = row.indexOf(false, x);
  const w = (end < 0 ? grid.length : end) - x;
  return `M${x + QUIET} ${y + QUIET}h${w}v1h-${w}z`;
})).join("");
export const qrPath = (digits) => draw(qrMatrix(digits));
/** Lado do desenho com a margem. */
export const QR_SIDE = CODE.size + QUIET * 2;
/** Endereço de até 53 letras. Maior que isso não cabe: devolve null e a tela mostra outro caminho. */
export const qrLink = (url) => (url.length <= LINK.max ? draw(qrMatrix(url, LINK)) : null);
export const QR_LINK_SIDE = LINK.size + QUIET * 2;
