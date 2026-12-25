/** Roda no navegador. Devolve o que está errado, com o texto, para achar rápido. */
export function defeitos() {
  const w = document.documentElement.clientWidth, achados = [];
  // Até 2 px é rótulo só para leitor de tela.
  const visto = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 2 && r.height > 2 && c.visibility !== "hidden" && c.opacity !== "0"; };
  const rola = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (["auto", "scroll", "hidden", "clip"].includes(getComputedStyle(p).overflowX)) return true; return false; };
  if (document.documentElement.scrollWidth > w) achados.push(`a página rola de lado: ${document.documentElement.scrollWidth} px em ${w}`);
  for (const e of document.querySelectorAll("h1,h2,h3,p,a,button,label,strong,b,li,dt,dd,input,textarea")) {
    if (!visto(e) || e.closest(".sr-only,[aria-hidden=true],svg")) continue;
    const r = e.getBoundingClientRect(), nome = `<${e.tagName.toLowerCase()}> "${(e.innerText || e.value || "").trim().replace(/\s+/g, " ").slice(0, 40)}"`;
    if ((r.right > w + 1 || r.left < -1) && !rola(e)) achados.push(`${nome} passa da tela: ${Math.round(r.left)} a ${Math.round(r.right)}`);
  }
  // Palavra partida: a mesma palavra começa em uma linha e termina em outra, sem hífen.
  const textos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = textos.nextNode());) {
    const pai = n.parentElement;
    if (!n.data.trim() || !visto(pai) || pai.closest(".sr-only,[aria-hidden=true],svg,script,style,textarea")) continue;
    const botao = pai.closest("button,a"), caixa = botao && getComputedStyle(botao).display !== "inline" && botao.getBoundingClientRect();
    if (caixa) {
      const letras = document.createRange(); letras.selectNodeContents(n);
      const solto = (e) => { for (let p = e; p && p !== botao; p = p.parentElement) if (["absolute", "fixed"].includes(getComputedStyle(p).position)) return true; return false; }; // o contador do sino fica na borda de propósito
      if (!solto(pai) && !rola(pai) && [...letras.getClientRects()].some((r) => r.right > caixa.right + 2 || r.left < caixa.left - 2)) achados.push(`"${n.data.trim().slice(0, 40)}" não cabe no botão`);
    }
    for (const m of n.data.matchAll(/[\p{L}\d]{3,24}/gu)) {
      const faixa = document.createRange(); faixa.setStart(n, m.index); faixa.setEnd(n, m.index + m[0].length);
      const linhas = new Set([...faixa.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top)));
      if (linhas.size > 1) achados.push(`palavra partida: "${m[0]}"`);
    }
  }
  return [...new Set(achados)].slice(0, 12);
}
