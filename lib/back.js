/** A tela em que a pessoa estava quando a sessão venceu. Quem grava é components/app/SessionEnd. */
const KEY = "ponto.volta";
const OUT = /^\/(autonomo|empresa|admin)\/(entrar|cadastro|baixar)(\/|$)/;

/** Só vale caminho deste site e de dentro de uma área: o endereço guardado pode ter sido trocado por alguém. */
export function safePath(path, origin) {
  if (typeof path !== "string" || !/^\/[^/\\]/.test(path)) return null;
  let url;
  try { url = new URL(path, origin); } catch { return null; }
  const area = url.pathname.match(/^\/(autonomo|empresa|admin)(\/|$)/)?.[1];
  if (url.origin !== origin || !area || OUT.test(url.pathname)) return null;
  return { area, path: url.pathname + url.search };
}
const peek = () => { try { return safePath(sessionStorage.getItem(KEY), window.location.origin); } catch { return null; } };
/** Área da tela guardada, ou vazio. */
export const backArea = () => peek()?.area || "";
/** Endereço para voltar, se for da área em que a pessoa entrou. Usa uma vez e apaga. */
export function takeBack(area) {
  const back = peek();
  try { sessionStorage.removeItem(KEY); } catch {}
  return back?.area === area ? back.path : "";
}
