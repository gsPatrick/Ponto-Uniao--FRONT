/** 25/12/2026: no resumo de Publicar, "4" ficava em uma linha e "horas" na outra. Número e unidade andam juntos em qualquer largura. */
import { defeitos } from "../apoio/defeitos.js";
import { abrir, comTema, expect, guardar, largura, parada, publicarRegras, test } from "../apoio/tela.js";

/** No navegador: valor em mais de uma linha, valor fora do cartão e nome partido no meio da palavra. */
function partidos() {
  const linhas = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; };
  return [...document.querySelectorAll('aside[aria-label="Resumo"] dl > div')].filter((d) => d.offsetParent).flatMap((d) => {
    const [dt, dd] = [d.querySelector("dt"), d.querySelector("dd")], caixa = d.getBoundingClientRect(), v = dd.getBoundingClientRect(), erros = [];
    if (linhas(dd) !== 1) erros.push(`em ${linhas(dd)} linhas: ${dd.textContent}`);
    if (v.right > caixa.right + 1 || v.left < caixa.left - 1 || dd.scrollWidth > dd.clientWidth + 1) erros.push(`fora: ${dd.textContent}`);
    if (dt.getBoundingClientRect().right > v.left + 1 && dt.getBoundingClientRect().bottom > v.top + 1) erros.push(`por cima: ${dt.textContent}`);
    const no = dt.firstChild; for (const p of dt.textContent.matchAll(/\S+/g)) { let a = 0; const topos = new Set(); for (const t of dt.childNodes) { for (let i = 0; i < t.textContent.length; i++, a++) if (a >= p.index && a < p.index + p[0].length) { const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + 1); topos.add(Math.round(r.getBoundingClientRect().top)); } } if (no && topos.size > 1 && p[0].length < 20) erros.push(`palavra partida: ${p[0]}`); }
    return erros;
  }).concat([...document.querySelectorAll('aside[aria-label="Resumo"] strong')].filter((s) => /R\$/.test(s.textContent) && (linhas(s.querySelector("[aria-hidden]")) !== 1 || s.querySelector("[aria-hidden]").getBoundingClientRect().right > s.parentElement.getBoundingClientRect().right + 1)).map((s) => `total partido: ${s.textContent}`));
}
const DIAS = Array.from({ length: 12 }, (_, i) => `2026-12-${10 + i}`);
const CASOS = {
  "nada escolhido": [null, {}, "4 horas"],
  "10 h 30 min": [{ start: 8, hours: 10.5, seats: 2, days: ["2026-12-16"] }, { HOURS_MAX: 12 }, "10 h 30 min"],
  "valores muito grandes": [{ start: 8, hours: 23.5, seats: 200, days: DIAS, rate: 1000, bonus: 50 }, { HOURS_MAX: 24, SEATS_MAX: 200, RATE_KIND: "sugerido", RATE_MAX: 1000, COMPANY_FEE: 12.75 }, "23 h 30 min"],
};
for (const [nome, [rascunho, regras, tempo]] of Object.entries(CASOS)) for (const tema of ["claro", "escuro"]) test(`resumo de Publicar, ${nome}, ${tema}: número e unidade na mesma linha`, async ({ page }) => {
  await comTema(page, tema); if (rascunho) await guardar(page, { sessao: { "empresa.rascunho": { roleId: "caixa", unit: "Centro", ...rascunho } } });
  await abrir(page, "/empresa"); if (Object.keys(regras).length) await publicarRegras(page, regras); await abrir(page, "/empresa/nova");
  await expect(page.locator("dd", { hasText: tempo })).toHaveCount(1); await parada(page);
  if (nome.startsWith("valores")) await expect(page.locator('aside[aria-label="Resumo"]')).toContainText(/R\$\s\d{2,3}\.\d{3}\.\d{3},\d\d/);
  for (const w of [320, 360, 390, 768, 1024, 1100, 1280, 1366, 1472, 1600, 1920, 2560]) for (const alto of [760, 1100]) {
    await largura(page, w); await page.setViewportSize({ width: w, height: alto }); await parada(page);
    expect(await page.evaluate(partidos), `${w}x${alto}`).toEqual([]); expect(await page.evaluate(defeitos), `${w}x${alto}`).toEqual([]);
    if (process.env.CAPTURAS && [320, 1472].includes(w) && alto === 760) await page.locator('aside[aria-label="Resumo"] > div').first().screenshot({ path: `${process.env.CAPTURAS}/resumo-${nome.replace(/ /g, "-")}-${tema}-${w}.png` });
  }
});
