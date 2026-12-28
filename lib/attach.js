/**
 * Anexos do suporte: o que entra, quanto cabe e como a foto fica leve no próprio aparelho.
 * Os limites são regras do painel, lidas na hora (ATTACH_MB e ATTACH_EACH). O tipo vem do conteúdo, como lá.
 */
import { fileSize } from "@/lib/file";
import { ATTACH_MB } from "@/lib/rules";

export const attachMax = () => ATTACH_MB * 1024 * 1024;
export const ATTACH_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf";
export const ATTACH_PHOTOS = "image/jpeg,image/png,image/webp,image/heic,image/heif";
const HUGE = 60e6; // abrir uma foto maior que isto pode travar o celular
const SIDES = [[2400, 0.85], [2000, 0.75], [1600, 0.65]];
const refuse = (text) => { throw Object.assign(new Error(text), { refused: true }); };

/** jpg | png | webp | heic | pdf, ou vazio. Lê o começo do arquivo e ignora o nome. */
export function kindOf(bytes) {
  const text = String.fromCharCode(...bytes.slice(0, 12));
  if (text.startsWith("%PDF-")) return "pdf";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (text.startsWith("\u0089PNG")) return "png";
  if (text.startsWith("RIFF") && text.slice(8, 12) === "WEBP") return "webp";
  return text.slice(4, 8) === "ftyp" && /^(hei|hev|mif1|msf1)/.test(text.slice(8, 12)) ? "heic" : "";
}
export const nameAs = (name, ext) => `${(name || "").replace(/\.(jpe?g|png|webp|heic|heif|pdf)$/i, "").trim() || "arquivo"}.${ext}`;
export const pdfTooBig = (size) => (size > attachMax() ? `Este PDF tem ${fileSize(size)}. Cabem até ${ATTACH_MB} MB. Envie só as páginas que importam, ou uma foto delas.` : "");

/** Já na posição certa. O Safari às vezes só abre HEIC pelo caminho da imagem comum. */
async function draw(file) {
  try { return await createImageBitmap(file); } catch {}
  const img = new Image(), url = URL.createObjectURL(file);
  try { img.src = url; await img.decode(); return img; } catch { return null; } finally { URL.revokeObjectURL(url); }
}
async function shrink(bitmap) {
  const [width, height] = [bitmap.naturalWidth || bitmap.width, bitmap.naturalHeight || bitmap.height];
  for (const [side, quality] of SIDES) {
    const k = Math.min(1, side / Math.max(width, height));
    const el = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) });
    const ctx = el.getContext("2d");
    ctx.fillStyle = "#fff"; // PNG transparente
    ctx.fillRect(0, 0, el.width, el.height);
    ctx.drawImage(bitmap, 0, 0, el.width, el.height);
    const blob = await new Promise((ok) => el.toBlob(ok, "image/jpeg", quality));
    el.width = 0; // o iPhone só devolve a memória assim
    if (blob && blob.size <= attachMax()) return blob;
  }
  return null;
}
/** Do arquivo escolhido para o que vai ser enviado. Lança { refused, message } quando não serve. A foto refeita também perde a localização. */
export async function prepare(file) {
  if (!file.size) refuse("Este arquivo está vazio. Escolha outro.");
  const kind = kindOf(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
  if (!kind) refuse("Este tipo de arquivo não entra aqui. Envie uma foto (JPG, PNG ou WEBP) ou um PDF.");
  if (kind === "pdf") {
    const big = pdfTooBig(file.size);
    if (big) refuse(big);
    return new File([file], nameAs(file.name, "pdf"), { type: "application/pdf" });
  }
  if (file.size > HUGE) refuse("Esta foto é grande demais para este aparelho. Tire um print dela e envie o print.");
  const picture = await draw(file);
  if (!picture) {
    refuse(kind === "heic" ? "Esta foto está em HEIC, o formato do iPhone, e este aparelho não consegue abrir. Tire um print da foto e envie o print." : "Não deu para abrir esta foto. Ela pode estar incompleta. Escolha outra.");
  }
  const blob = await shrink(picture);
  picture.close?.();
  if (!blob) refuse("Não deu para diminuir esta foto. Tire um print dela e envie o print.");
  return new File([blob], nameAs(file.name, "jpg"), { type: "image/jpeg" });
}
export const typeOf = (file) => (file.type === "application/pdf" ? "pdf" : "imagem");
/** O que a lista mostra quando a mensagem não tem texto. */
export function attachText(list = []) {
  if (!list.length) return "";
  if (list.length > 1) return `${list.length} anexos`;
  return list[0].tipo === "imagem" ? "Foto" : list[0].nome;
}
