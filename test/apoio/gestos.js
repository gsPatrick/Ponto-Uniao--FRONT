/** Gestos dos testes ligados do autônomo: abre a tela, toca e confere que a API aceitou, ou recusou, aquele pedido. */
import { entrar, expect, pedir, test } from "./ligado.js";
import { irPara } from "./ir.mjs";

export const ve = (l) => l.filter({ visible: true }).first(), botao = (p, name, exact) => ve(p.getByRole("button", { name, exact })), folha = (page) => page.getByRole("dialog").last();
export const abrir = async (page, tela) => { await irPara(page, `/autonomo${tela}`); await expect(ve(page.locator("main"))).toContainText(/\S{3}/, { timeout: 60_000 }); await expect(page.getByText("Esta tela não abriu")).toHaveCount(0); };
const resposta = async (page, metodo, caminho, gesto) => { const r = page.waitForResponse((x) => caminho.test(new URL(x.url()).pathname) && x.request().method() === metodo, { timeout: 30_000 }); await gesto(); return r; };
export async function foi(page, metodo, caminho, gesto) {
  const x = await resposta(page, metodo, caminho, gesto); expect(x.status(), `${metodo} ${x.url()} ${await x.text().catch(() => "")}`.slice(0, 500)).toBeLessThan(300);
  return x.json().catch(() => null);
}
/** A API recusou, e o motivo dela está escrito na tela. */
export async function negou(page, metodo, caminho, gesto) {
  const x = await resposta(page, metodo, caminho, gesto); expect(x.status()).toBeGreaterThanOrEqual(400); const { message } = await x.json(); expect(message).toBeTruthy();
  await expect(page.getByText(message, { exact: false }).filter({ visible: true }).first()).toBeVisible(); return message;
}
export const base = async (page) => { const r = await pedir(page, "GET", "/autonomo/base", undefined, "autonomo"); expect(r.status).toBe(200); return r.corpo; };
/** A participação da pessoa naquela missão, como a API guarda. */
export const minha = async (page, id) => { const m = (await base(page)).missions.find((x) => (id ? x.id === id : x.people.some((p) => p.id === "voce"))); return { m, me: m?.people.find((p) => p.id === "voce") }; };
/** Outra conta, em outro navegador: a loja, a equipe ou um segundo aparelho. pede(metodo, caminho, corpo) exige que a API aceite. */
export async function outra(browser, email, area) {
  const c = await browser.newContext({ baseURL: test.info().project.use.baseURL }), page = await c.newPage(); await entrar(page, email);
  return { page, fecha: () => c.close(), pede: async (metodo, caminho, corpo) => { const r = await pedir(page, metodo, caminho, corpo, area); expect(r.status, `${metodo} ${caminho} ${JSON.stringify(r.corpo)}`.slice(0, 400)).toBeLessThan(300); return r.corpo; } };
}
/** O id da pessoa, do lado da loja. */
export const pessoaDe = async (loja, missao) => { const m = await loja.pede("GET", `/empresa/missoes/${missao}`); return m.people[0].id; };
export const PDF = { name: "papel.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF") };
