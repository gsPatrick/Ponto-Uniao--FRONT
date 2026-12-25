/**
 * Foto: ler, enquadrar e recortar. Tudo acontece no aparelho.
 *
 * O corte é { x, y, z, r }: deslocamento do centro (1 = lado do quadro),
 * aproximação (1 = preenche o quadro) e giro em graus. Como não depende de
 * pixels, o mesmo corte vale na tela, na prévia e no arquivo final.
 */
const BASE = 1080;
const OUT = 512;
const MAX_FILE = 20e6;
export const MAX_ZOOM = 4;

/** Lado da foto dentro do quadro, já considerando o giro. */
const sides = ({ w, h }, r) => {
  const min = Math.min(w, h);
  return Math.abs(r / 90) % 2 ? [h / min, w / min] : [w / min, h / min];
};
const between = (v, max) => Math.min(max, Math.max(-max, v));

/** Segura o corte: a foto sempre cobre o quadro inteiro. */
export function fit(photo, crop) {
  const z = Math.min(MAX_ZOOM, Math.max(1, crop.z));
  const [w, h] = sides(photo, crop.r);
  return { r: crop.r, z, x: between(crop.x, (w * z - 1) / 2), y: between(crop.y, (h * z - 1) / 2) };
}
/** Em foto de pé o rosto costuma estar em cima: começa um pouco para lá. */
export const firstCrop = (photo) => fit(photo, { x: 0, y: (sides(photo, 0)[1] - 1) * 0.18, z: 1, r: 0 });

/** Aproxima mantendo parado o ponto (px, py) que está sob o dedo. */
export function zoomAt(photo, crop, z, px = 0, py = 0) {
  const next = Math.min(MAX_ZOOM, Math.max(1, z));
  const k = next / crop.z;
  return fit(photo, { ...crop, z: next, x: px - (px - crop.x) * k, y: py - (py - crop.y) * k });
}
export const turn = (photo, c) => fit(photo, { ...c, r: c.r + 90, x: -c.y, y: c.x });

function canvas(w, h) {
  const el = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const ctx = el.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#fff"; // PNG transparente
  ctx.fillRect(0, 0, w, h);
  return [el, ctx];
}

/** Abre o arquivo e devolve { src, w, h } em tamanho leve. Lança erro com texto pronto. */
export async function readPhoto(file) {
  if (!file.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  if (file.size > MAX_FILE) throw new Error("A foto passa de 20 MB. Escolha uma menor.");
  let bitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error("Não deu para abrir esta foto. Tente uma em JPG ou PNG."); }
  const k = Math.min(1, BASE / Math.min(bitmap.width, bitmap.height), (BASE * 2) / Math.max(bitmap.width, bitmap.height));
  const [w, h] = [Math.max(1, Math.round(bitmap.width * k)), Math.max(1, Math.round(bitmap.height * k))];
  const [el, ctx] = canvas(w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return { src: el.toDataURL("image/jpeg", 0.85), w, h };
}

/** O recorte final, quadrado. */
export async function cutPhoto(photo, crop) {
  const img = new Image();
  img.src = photo.src;
  await img.decode();
  const [el, ctx] = canvas(OUT, OUT);
  ctx.translate(OUT / 2 + crop.x * OUT, OUT / 2 + crop.y * OUT);
  ctx.rotate((crop.r * Math.PI) / 180);
  const k = (crop.z * OUT) / Math.min(photo.w, photo.h);
  ctx.drawImage(img, (-photo.w * k) / 2, (-photo.h * k) / 2, photo.w * k, photo.h * k);
  return el.toDataURL("image/jpeg", 0.88);
}
