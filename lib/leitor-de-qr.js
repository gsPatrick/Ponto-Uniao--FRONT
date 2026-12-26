/**
 * Leitor de QR Code. Usa o do navegador quando existe (Chrome no Android); sem ele (iPhone, Safari, Firefox), o jsQR, dentro do aplicativo.
 * As duas formas respondem igual: read(video) devolve o texto, ou "" se ainda não achou.
 */
const SIDE = 640; // lado maior da imagem analisada: dá para ler de perto e de longe sem pesar no aparelho

/** O leitor do navegador, ou null. */
async function native() {
  try { return "BarcodeDetector" in window && (await window.BarcodeDetector.getSupportedFormats()).includes("qr_code") ? new window.BarcodeDetector({ formats: ["qr_code"] }) : null; } catch { return null; }
}

/** Lê uma imagem já em pontos: { data, width, height }, como a do canvas. */
export const textIn = (jsQR, { data, width, height }) => jsQR(data, width, height, { inversionAttempts: "attemptBoth" })?.data ?? "";

export async function qrReader() {
  const own = await native();
  if (own) return async (video) => (await own.detect(video))[0]?.rawValue ?? "";
  const jsQR = (await import("jsqr")).default;
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  return async (video) => {
    const { videoWidth: w, videoHeight: h } = video;
    if (!w || !h) return "";
    const k = Math.min(1, SIDE / Math.max(w, h));
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
    pen.drawImage(video, 0, 0, canvas.width, canvas.height);
    return textIn(jsQR, pen.getImageData(0, 0, canvas.width, canvas.height));
  };
}
