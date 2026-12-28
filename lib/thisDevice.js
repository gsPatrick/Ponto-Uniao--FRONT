/** O nome que a pessoa dá ao aparelho, para o botão de baixar. device: ver hooks/useInstall. O iPad se apresenta como Mac; quem chama já separou os dois. */
export function downloadName(device, ready, ua = typeof navigator === "undefined" ? "" : navigator.userAgent) {
  if (device === "ios") return /iPhone|iPod/.test(ua) ? "Baixar no iPhone" : "Baixar no iPad";
  if (device === "android") return /Mobile/.test(ua) ? "Baixar no celular" : "Baixar no tablet";
  return device === "computador" && ready ? "Instalar neste computador" : "Baixar o aplicativo";
}
