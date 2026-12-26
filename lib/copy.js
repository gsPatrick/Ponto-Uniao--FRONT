/** Copia um texto. O navegador que nega a área de transferência (dentro de outro aplicativo, endereço sem https) ainda aceita o jeito antigo. Devolve se copiou. */
export default async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {}
  const back = document.activeElement, el = Object.assign(document.createElement("textarea"), { value: text, readOnly: true });
  el.style.cssText = "position:fixed;top:0;opacity:0;font-size:16px";
  (document.querySelector("dialog[open]") ?? document.body).append(el); // com uma folha aberta, só o que está nela recebe foco
  el.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch {}
  el.remove();
  back?.focus?.({ preventScroll: true });
  return ok;
}
