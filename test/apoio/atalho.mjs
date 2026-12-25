/** Deixa o node:test ler o código do site: resolve "@/" e completa o ".js" que só o Next completa. */
import { existsSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

const RAIZ = new URL("../../", import.meta.url);
const arquivo = (url) => { const c = fileURLToPath(url); return existsSync(c) && statSync(c).isFile(); };
registerHooks({
  resolve(nome, contexto, proximo) {
    if (!nome.startsWith("@/") && !contexto.parentURL?.startsWith(RAIZ.href)) return proximo(nome, contexto); // a API também usa este arquivo, no contrato
    const base = nome.startsWith("@/") ? new URL(nome.slice(2), RAIZ) : nome.startsWith(".") ? new URL(nome, contexto.parentURL) : null;
    if (!base || base.href.includes("/node_modules/")) return proximo(nome, contexto);
    const achado = [base.href, `${base.href}.js`, `${base.href}/index.js`].find(arquivo);
    if (!achado) throw new Error(`Não achei ${nome}, pedido por ${contexto.parentURL}`);
    return proximo(achado, contexto);
  },
  // O package.json do site não diz "module"; sem isto, o Node leria cada arquivo duas vezes para descobrir.
  load(url, contexto, proximo) {
    const nosso = url.startsWith(RAIZ.href) && !url.includes("/node_modules/") && url.split("?")[0].endsWith(".js");
    return proximo(url, nosso ? { ...contexto, format: "module" } : contexto);
  },
});
