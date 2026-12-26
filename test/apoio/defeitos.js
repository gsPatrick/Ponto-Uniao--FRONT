/** Roda no navegador. Devolve o que está errado, com o texto, para achar rápido. */
export function defeitos() {
  const w = document.documentElement.clientWidth, achados = [];
  // Título que sai da vista e fica só para o leitor de tela, como em um tópico aberto de Configurações.
  const recortado = (e) => { for (let p = e; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).clipPath === "inset(50%)") return true; return false; };
  // Até 2 px é rótulo só para leitor de tela.
  const visto = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 2 && r.height > 2 && c.visibility !== "hidden" && c.opacity !== "0" && !recortado(e); };
  const rola = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (["auto", "scroll", "hidden", "clip"].includes(getComputedStyle(p).overflowX)) return true; return false; };
  if (document.documentElement.scrollWidth > w) achados.push(`a página rola de lado: ${document.documentElement.scrollWidth} px em ${w}`);
  // Com uma folha aberta, só ela é medida: a página de trás perde a largura da barra de rolagem.
  const folha = [...document.querySelectorAll("dialog[open]")].pop(), raiz = folha || document.body;
  if (folha && folha.scrollWidth > folha.clientWidth + 1) achados.push(`a folha corta o conteúdo: ${folha.scrollWidth} px em ${folha.clientWidth}`);
  for (const e of raiz.querySelectorAll("h1,h2,h3,p,a,button,label,strong,b,li,dt,dd,input,textarea")) {
    if (!visto(e) || e.closest(".sr-only,[aria-hidden=true],svg")) continue;
    const r = e.getBoundingClientRect(), nome = `<${e.tagName.toLowerCase()}> "${(e.innerText || e.value || "").trim().replace(/\s+/g, " ").slice(0, 40)}"`;
    if ((r.right > w + 1 || r.left < -1) && !rola(e)) achados.push(`${nome} passa da tela: ${Math.round(r.left)} a ${Math.round(r.right)}`);
  }
  // Escolha pintada da cor do cartão que a segura: some, e vira texto solto. Fundo transparente é a trilha de um seletor.
  const fundo = (e) => getComputedStyle(e).backgroundColor, vazio = /^(transparent|rgba\(.*, 0\))$/;
  for (const b of raiz.querySelectorAll("button[aria-pressed=false]")) {
    if (!visto(b) || vazio.test(fundo(b)) || parseFloat(getComputedStyle(b).borderTopWidth) || getComputedStyle(b).boxShadow !== "none") continue;
    let atras = b.parentElement; while (atras && vazio.test(fundo(atras))) atras = atras.parentElement;
    if (atras && fundo(atras) === fundo(b)) achados.push(`a escolha "${b.innerText.trim().slice(0, 40)}" some no fundo`);
  }
  // Palavra partida: a mesma palavra começa em uma linha e termina em outra, sem hífen.
  const textos = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n; (n = textos.nextNode());) {
    const pai = n.parentElement;
    if (!n.data.trim() || !visto(pai) || pai.closest(".sr-only,[aria-hidden=true],svg,script,style,textarea")) continue;
    const botao = pai.closest("button,a"), caixa = botao && getComputedStyle(botao).display !== "inline" && botao.getBoundingClientRect();
    if (caixa) {
      const letras = document.createRange(); letras.selectNodeContents(n);
      const solto = (e) => { for (let p = e; p && p !== botao; p = p.parentElement) if (["absolute", "fixed"].includes(getComputedStyle(p).position)) return true; return false; }; // o contador do sino fica na borda de propósito
      if (!solto(pai) && !rola(pai)) {
        const fora = [...letras.getClientRects()].find((r) => r.right > caixa.right + 2 || r.left < caixa.left - 2), px = (r) => `${Math.round(r.left)} a ${Math.round(r.right)}`;
        if (fora) achados.push(`"${n.data.trim().slice(0, 40)}" não cabe no botão: ${px(fora)}, e o botão vai de ${px(caixa)}`);
      }
    }
    const css = getComputedStyle(pai), hifen = css.hyphens === "auto" ? parseInt(css.hyphenateLimitChars, 10) || 5 : Infinity; // daí em diante o navegador parte com hífen
    for (const m of n.data.matchAll(/[\p{L}\d]{3,}/gu)) {
      // Mais de 24 letras sem espaço, como um e-mail comprido, não cabe em 320 px: só partindo.
      const inteira = n.data.slice(0, m.index).match(/\S*$/)[0].length + n.data.slice(m.index).match(/^\S+/)[0].length;
      // E-mail não tem onde quebrar: em tela estreita, qualquer um parte.
      if (/@/.test(n.data.slice(0, m.index).match(/\S*$/)[0]) || inteira > 24 || (m[0].length >= hifen && /^\p{L}+$/u.test(m[0]))) continue;
      const faixa = document.createRange(); faixa.setStart(n, m.index); faixa.setEnd(n, m.index + m[0].length);
      const linhas = new Set([...faixa.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top)));
      if (linhas.size > 1) achados.push(`palavra partida: "${m[0]}"`);
    }
  }
  return [...new Set(achados)].slice(0, 12);
}
