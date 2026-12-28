import { LIVE } from "@/lib/api";
import download from "@/lib/download";
import { pdfOf } from "@/lib/pdf";
import { openFile } from "@/services/live/arquivo";

/** Transforma o desenho em PNG, que abre em qualquer aparelho. */
export async function toPng(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = Object.assign(document.createElement("canvas"), { width: img.naturalWidth * 2, height: img.naturalHeight * 2 });
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("PNG"))), "image/png"));
}
/** Prepara cada letra da marca uma vez só. Dentro de um desenho, o navegador não usa as letras da página. */
let fonts;
const font = async (name) => { const r = await fetch(`/email/fontes/${name}.woff2`); if (!r.ok) throw new Error("fonte"); return btoa(Array.from(new Uint8Array(await r.arrayBuffer()), (b) => String.fromCharCode(b)).join("")); };
const face = (name, file) => `@font-face{font-family:${name};font-weight:200 800;src:url(data:font/woff2;base64,${file}) format("woff2")}`;
/** O papel com as letras da marca. Sem internet, sai com a letra comum. */
export async function dressed(src) {
  fonts ??= Promise.all([font("bricolage"), font("instrument")]).catch((e) => { fonts = null; throw e; });
  try {
    const [title, body] = await fonts;
    return src.replace(/%3E/, `%3E${encodeURIComponent(`<style>${face("Titulo", title)}${face("Texto", body)}svg{font-family:Texto,Helvetica,Arial,sans-serif}.titulo{font-family:Titulo,Helvetica,Arial,sans-serif}</style>`)}`);
  } catch { return src; }
}
async function toJpeg(src) {
  const img = new Image();
  img.src = await dressed(src);
  await img.decode();
  const canvas = Object.assign(document.createElement("canvas"), { width: img.naturalWidth * 2, height: img.naturalHeight * 2 }), ink = canvas.getContext("2d");
  await new Promise((ok) => setTimeout(ok, 60)); // o Safari só desenha com a letra nova depois de um instante
  ink.fillStyle = "#fff"; ink.fillRect(0, 0, canvas.width, canvas.height); ink.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("JPEG"))), "image/jpeg", 0.92));
  return { width: canvas.width, height: canvas.height, bytes: new Uint8Array(await blob.arrayBuffer()) };
}
/** Baixa um papel do sistema em PDF, com todas as páginas. Com a API, o arquivo é o dela; na demonstração, é montado aqui. */
export async function savePaper({ id, pdf, pages }) {
  const name = `ponto-uniao-${id}.pdf`;
  if (LIVE && pdf) return saveBlob(await openFile(`/api/v1${pdf}`, id), name);
  const images = [];
  for (const p of pages) images.push(await toJpeg(p.src));
  saveBlob(new Blob([pdfOf(images)], { type: "application/pdf" }), name);
}
export const saveBlob = (blob, name) => download(name, blob, blob.type);
export const fileName = (id, page) => `ponto-uniao-${id}-${page.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "")}.png`;
