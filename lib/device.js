/** De que marca e de que tipo é um aparelho, pelo nome que a API guardou ("iPhone", "Celular Android", "Computador Windows") ou pelo sistema dele. */
const BRANDS = [[/iphone|ipad|ios|mac/i, "apple"], [/android/i, "android"], [/windows/i, "windows"], [/linux/i, "linux"]];
const KINDS = [[/ipad|tablet/i, "tablet"], [/iphone|celular|android|ios/i, "mobile"]];
const find = (list, text) => list.find(([re]) => re.test(text))?.[1];
export function deviceOf(s) {
  const text = `${s?.aparelho ?? ""} ${s?.sistema ?? ""}`;
  return { brand: find(BRANDS, text) ?? "", kind: find(KINDS, text) ?? "computer" };
}
