/**
 * Abre um endereço apesar da recarga automática do Next. Em desenvolvimento, compilar a tela nova faz a tela aberta recarregar sozinha,
 * e essa recarga atropela a ida: a página volta para onde estava (25/12/2026, Ganhos sem dados parava no Início na primeira abertura;
 * visto pedido a pedido). Só pede de novo, uma vez, com o sinal dessa recarga: a tela anterior foi pedida outra vez, inteira, antes de
 * a nova chegar a abrir. Desvio do produto acontece depois que a nova abre, ou vem do servidor, e continua reprovando.
 */
export async function irPara(page, caminho, { espera = 5_000 } = {}) {
  const antes = page.url(), alvo = /^http/.test(antes) ? new URL(caminho, antes).href : caminho;
  let abriu = false, recarregou = false, chegou; const sinal = new Promise((r) => { chegou = r; });
  const navegou = (quadro) => { if (quadro === page.mainFrame() && quadro.url() !== antes) abriu = true; };
  const pediu = (r) => { if (!abriu && r.isNavigationRequest() && !r.redirectedFrom() && r.url() === antes) { recarregou = true; chegou(); } };
  const ir = () => page.goto(caminho, { waitUntil: "load" });
  if (alvo === antes) return void await ir();
  page.on("framenavigated", navegou); page.on("request", pediu);
  try {
    let erro = null; await ir().catch((e) => { erro = e; });
    // O cancelamento chega ao teste instantes antes do pedido que o causou.
    if (/ERR_ABORTED/.test(erro?.message)) { let limite; await Promise.race([sinal, new Promise((r) => { limite = setTimeout(r, espera); })]); clearTimeout(limite); }
    if (erro && !(recarregou && /ERR_ABORTED|interrupted by another navigation/.test(erro.message))) throw erro;
    if (!recarregou) return;
  } finally { page.off("framenavigated", navegou); page.off("request", pediu); }
  await page.waitForLoadState("load");
  if (page.url() !== antes) return;
  console.log(`O Next recarregou a tela anterior no meio da ida a ${caminho}: pedida de novo, uma vez.`);
  await ir();
}
