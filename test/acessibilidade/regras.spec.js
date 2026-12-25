/** WCAG 2.2 A e AA, com o axe, nas telas de todas as áreas. */
import AxeBuilder from "@axe-core/playwright";
import { adiadoEm } from "../apoio/adiados.js";
import { abrirTela, comTema, conferirTema, expect, test } from "../apoio/tela.js";
import { PARTES, TELAS, temasDe } from "../apoio/telas-do-site.js";

for (const tela of [...Object.values(TELAS).flat(), ...PARTES]) for (const tema of temasDe(tela)) {
  test(`${tela} pode ser usada por todos, tema ${tema}`, async ({ page }) => {
    await comTema(page, tema);
    await abrirTela(page, tela);
    if (tema === "escuro") await conferirTema(page, tema);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const adiadas = violations.filter((v) => adiadoEm(tela, v.id));
    for (const v of adiadas) test.info().annotations.push({ type: "adiado", description: adiadoEm(tela, v.id).motivo });
    expect(violations.filter((v) => !adiadas.includes(v)).map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}
