/** O primeiro acesso: o guia só pergunta o que falta, respeita o papel, e o cartão nunca cobre a parte acesa. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { placeOf } from "@/components/app/Guide/place";
import { asksOf, stopsOf } from "@/components/app/Guide/stops";
import { companyStore, getSettings } from "@/services/settings";

const ler = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
test("autônomo: pergunta só o que o cadastro deixou em branco", () => {
  const novo = { ...getSettings(), apelido: "Ana Souza Lima", foto: "", contatoTelefone: "" };
  assert.deepEqual(asksOf("autonomo", novo, { name: "Ana Souza Lima", push: "perguntar" }), ["foto", "apelido", "contato", "avisos"]);
  assert.deepEqual(asksOf("autonomo", { ...novo, apelido: "Ana", foto: "x", contatoTelefone: "(11) 90000-0000" }, { name: "Ana Souza Lima", push: "sem" }), []);
});
test("empresa: quem não cuida da conta não recebe pergunta sobre ela", () => {
  const dona = { ...companyStore.get(), foto: "", sobre: "", unidades: [{ id: "a", nome: "A", chegada: "" }] };
  assert.deepEqual(asksOf("empresa", dona, { push: "ligado" }), ["logo", "sobre", "chegada"]);
  assert.deepEqual(asksOf("empresa", { ...dona, quem: "g2" }, { push: "perguntar" }), ["avisos"]);
});
test("cada parte do passeio existe na tela, e o convidado e o cadastro começam pelo guia", () => {
  const telas = ler("components/worker/WorkerHome/WorkerHome.js") + ler("components/company/CompanyHome/CompanyHome.js"), menu = ler("components/app/AppShell/AppShell.js");
  for (const area of ["autonomo", "empresa"]) for (const { at } of stopsOf(area, area === "empresa" ? companyStore.get() : getSettings())) assert.ok(at.startsWith("/") ? menu.includes(`href: "${at}"`) : telas.includes(`data-guia="${at}"`), at);
  for (const f of ["components/onboarding/WorkerOnboarding/WorkerOnboarding.js", "components/onboarding/CompanyOnboarding/CompanyOnboarding.js", "services/invite.js"]) assert.match(ler(f), /guia: "dados"/, f);
});
test("o cartão cabe na janela e não cobre a parte acesa, do celular ao computador", () => {
  const card = { width: 288, height: 230 };
  for (const w of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1470, height: 721 }]) for (const r of [[16, 60, 288, 900], [16, 300, 200, 120], [0, w.height - 60, 80, 60], [40, 20, 60, 40], [0, 0, w.width, w.height]]) {
    const rect = { left: r[0], top: r[1], width: r[2], height: r[3], right: r[0] + r[2], bottom: r[1] + r[3] }, { hole, card: c } = placeOf(rect, card, w), por = `${w.width}x${w.height} ${r}`;
    assert.ok(c.left >= 0 && c.top >= 0 && c.left + card.width <= w.width && c.top + card.height <= w.height, `fora: ${por}`);
    const cobre = c.left < hole.left + hole.width && c.left + card.width > hole.left && c.top < hole.top + hole.height && c.top + card.height > hole.top;
    if (w.height > 500 && r[1] < 400) assert.ok(!cobre, `cobre: ${por}`);
  }
});
// 27/12/2026: quem entrava pela primeira vez onde outra conta já tinha entrado via a página de erro, em "Seus repasses".
test("a semana escolhida em Repasses nunca passa do fim da lista", () => {
  for (const f of ["components/worker/WorkerHome/Cards.js", "components/worker/WorkerEarnings/Overview.js"]) assert.match(ler(f), /at = Math\.min\(picked \?\? Infinity, weeks\.length - 1\)/, f);
});
// 27/12/2026: a cópia da conta anterior só saía ao tocar em "Abrir minha área". Fechar antes mostrava os dados dela para a próxima.
test("entrar já apaga o que a conta anterior deixou no aparelho", () => {
  assert.match(ler("components/templates/AuthGate/AuthGate.js"), /const finish = [^]{0,220}clean\(to\)/);
});
