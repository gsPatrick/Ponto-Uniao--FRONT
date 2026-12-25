import download from "@/lib/download";

/** Transforma o desenho em PNG, que abre em qualquer aparelho. */
export async function toPng(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = Object.assign(document.createElement("canvas"), { width: img.naturalWidth * 2, height: img.naturalHeight * 2 });
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("PNG"))), "image/png"));
}
export const saveBlob = (blob, name) => download(name, blob, blob.type);
export const fileName = (id, page) => `ponto-uniao-${id}-${page.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "")}.png`;
