/** O site e as páginas de baixar com a API ligada: ela fora do ar, com nulos ou com texto enorme, e o site continua inteiro. A configuração vem pelo servidor; o que o navegador lê depois também não derruba. */
import { abrir, cabe, expect } from "../apoio/tela.js";
import { fingirApi, test } from "../apoio/api-de-mentira.js";
import { TELAS } from "../apoio/telas-do-site.js";
import { QUEBRADO } from "../apoio/volumes.js";

const PUBLICAS = TELAS.site.filter((t) => !/entrar|cadastro|convite/.test(t));
for (const tela of PUBLICAS) test(`${tela}: abre sem a API responder, sem pedir sessão nem dados de conta`, async ({ page }) => {
  const api = await fingirApi(page, "autonomo", { dentro: false }); await abrir(page, tela);
  expect(await page.locator("body").innerText()).not.toMatch(QUEBRADO); await cabe(page);
  expect(api.pedidos().map((p) => p.pedido).filter((p) => !["GET /config"].includes(p))).toEqual([]);
});
