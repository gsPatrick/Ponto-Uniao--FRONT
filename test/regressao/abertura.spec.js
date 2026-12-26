/**
 * 25/12/2026: a recarga do Next devolvia o teste para a tela anterior, e test/apoio/ir.mjs passou a pedir de novo. Aqui, com um navegador de verdade,
 * o desvio do produto não pode ganhar essa segunda chance. O lado da recarga depende de milésimos: a ordem gravada está em unidade/ir.test.js.
 */
import { createServer } from "node:http";
import { irPara } from "../apoio/ir.mjs";
import { cru, expect } from "../apoio/tela.js";

/** Três jeitos de o produto mandar de volta para /antes. */
const site = cru.extend({ site: async ({}, usar) => { // eslint-disable-line no-empty-pattern
  const pedidos = [], corpo = { "/troca": `location.replace("/antes")`, "/historico": `history.replaceState(null, "", "/antes")` };
  const s = createServer((req, res) => {
    pedidos.push(req.url);
    if (req.url === "/servidor") return void res.writeHead(307, { location: "/antes" }).end();
    res.writeHead(200, { "content-type": "text/html" }).end(`<!doctype html><h1>${req.url}</h1><script>${corpo[req.url] || ""}</script>`);
  });
  await new Promise((r) => { s.listen(0, "127.0.0.1", r); });
  await usar({ url: (c) => `http://127.0.0.1:${s.address().port}${c}`, pedidos });
  s.closeAllConnections(); await new Promise((r) => { s.close(r); });
} });
for (const desvio of ["/servidor", "/troca", "/historico"]) site(`desvio do produto para a tela anterior não é escondido: ${desvio}`, async ({ page, site: s }) => {
  await page.goto(s.url("/antes")); await irPara(page, s.url(desvio)).catch(() => {});
  await expect(page).toHaveURL(s.url("/antes")); expect(s.pedidos.filter((p) => p === desvio)).toHaveLength(1);
});
