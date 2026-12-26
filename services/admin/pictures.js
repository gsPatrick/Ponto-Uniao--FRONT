/** Fotos desenhadas para os exemplos do painel. Ninguém e nenhum lugar daqui existe. */
const BACK = ["#ffd9c2", "#c9d5f5", "#ffe9b3"], TILE = ["#0b1f5c", "#ff7a2f", "#4a5a8f"];
export function postPhoto(i) {
  const back = BACK[i % 3], ink = TILE[i % 3], light = TILE[(i + 1) % 3];
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="800" height="600"><rect width="400" height="300" fill="${back}"/><rect y="232" width="400" height="68" fill="${ink}" opacity=".16"/><g fill="${ink}"><rect x="40" y="62" width="320" height="10" rx="4"/><rect x="40" y="142" width="320" height="10" rx="4"/><rect x="40" y="222" width="320" height="10" rx="4"/></g>${Array.from({ length: 14 }, (_, k) => `<rect x="${52 + (k % 7) * 43}" y="${(k < 7 ? 84 : 164) + (k * 5) % 14}" width="32" height="${58 - (k * 5) % 14}" rx="5" fill="${k % 3 ? light : "#fff"}"/>`).join("")}</svg>`)}`;
}
