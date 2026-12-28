/** O primeiro acesso: o guia só pergunta o que falta, respeita o papel, e o cartão nunca cobre a parte acesa. */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { placeOf } from "@/components/app/Guide/place";
import { asksOf, pathOf, stopsOf } from "@/components/app/Guide/stops";
import { rulesNow } from "@/services/rules";
import { adminItems, MENU } from "@/lib/admin/menu";
import { companyStore, getSettings } from "@/services/settings";

const ler = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
test("autônomo: pergunta só o que o cadastro deixou em branco", () => {
  const novo = { ...getSettings(), apelido: "Ana Souza Lima", foto: "", contatoTelefone: "" };
  assert.deepEqual(asksOf("autonomo", novo, { name: "Ana Souza Lima", push: "perguntar" }), ["foto", "apelido", "contato", "avisos"]);
  assert.deepEqual(asksOf("autonomo", { ...novo, apelido: "Ana", foto: "x", contatoTelefone: "(11) 90000-0000" }, { name: "Ana Souza Lima", push: "sem" }), []);
});
// 28/12/2026: a camiseta virou obrigatória, e quem entrava só descobria no dia da missão.
test("autônomo: a camiseta obrigatória é pedida no primeiro acesso, menos para quem já pediu ou já recebeu", () => {
  const s = { ...getSettings(), apelido: "Ana", foto: "x", contatoTelefone: "(11) 90000-0000", camisetaEm: "", camiseta: null }, pede = (mais, shirt = true) => asksOf("autonomo", { ...s, ...mais }, { name: "Ana Souza", push: "sem", shirt });
  assert.deepEqual(pede({}), ["camiseta"]); assert.deepEqual(pede({ camiseta: { estado: "recusada" } }), ["camiseta"]);
  assert.deepEqual([pede({}, false), pede({ camisetaEm: "2026-12-28" }), pede({ camiseta: { estado: "pedida" } })], [[], [], []]);
});
test("empresa: quem não cuida da conta não recebe pergunta sobre ela", () => {
  const dona = { ...companyStore.get(), foto: "", sobre: "", unidades: [{ id: "a", nome: "A", chegada: "" }] };
  assert.deepEqual(asksOf("empresa", dona, { push: "ligado" }), ["logo", "sobre", "chegada"]);
  assert.deepEqual(asksOf("empresa", { ...dona, quem: "g2" }, { push: "perguntar" }), ["avisos"]);
});
/** Os itens do menu, lidos da própria moldura. */
const menu = (area) => (area === "admin" ? [...adminItems(), { href: "/admin/configuracoes", name: "Configurações", icon: "settings" }]
  : [...ler("components/app/AppShell/AppShell.js").matchAll(new RegExp(`\\{ href: "(/${area}[^"]*)", name: "([^"]+)",.*icon: "([^"]+)"`, "g"))].map(([, href, name, icon]) => ({ href, name, icon })));
const PAGINAS = {
  "/autonomo/relatorios": ["app/Reports/Reports"], "/empresa/relatorios": ["app/Reports/Reports"],
  "/autonomo/configuracoes": ["app/Settings/Settings"], "/empresa/configuracoes": ["app/Settings/Settings"],
  "/autonomo": ["worker/WorkerHome/WorkerHome"], "/autonomo/missoes": ["worker/WorkerMissions/WorkerMissions"], "/autonomo/ganhos": ["worker/WorkerEarnings/Overview", "worker/WorkerEarnings/WorkerEarnings"], "/autonomo/perfil": ["worker/WorkerProfile/WorkerProfile"],
  "/empresa": ["company/CompanyHome/CompanyHome"], "/empresa/faturas": ["company/CompanyWallet/CompanyWallet"], "/empresa/nova": ["company/CompanyPublish/CompanyPublish"], "/empresa/missoes": ["company/CompanyMissions/CompanyMissions"], "/empresa/conta": ["company/CompanyAccount/CompanyAccount"],
  "/autonomo/documentos": ["app/DataCenter/DataCenter"], "/empresa/documentos": ["app/DataCenter/DataCenter"], "/autonomo/regras": ["app/Rules/Rules"], "/empresa/regras": ["app/Rules/Rules"],
  "/autonomo/camiseta": ["worker/WorkerShirt/WorkerShirt"], "/autonomo/comunidade": ["worker/WorkerCommunity/WorkerCommunity"], "/autonomo/vida": ["worker/WorkerLife/WorkerLife"],
};
test("o guia anda pelas páginas, e cada parte que ele acende existe na página dela", () => {
  for (const area of ["autonomo", "empresa"]) {
    const partes = stopsOf(area, area === "empresa" ? { ...companyStore.get(), modo: "saldo" } : getSettings(), rulesNow().values, menu(area)).filter((s) => s.page && !s.press);
    assert.ok(new Set(partes.map((s) => pathOf(s.page))).size >= 4, `${area}: passa por poucas páginas`);
    for (const s of partes) { assert.ok(PAGINAS[pathOf(s.page)].some((f) => ler(`components/${f}.js`).includes(`data-guia="${s.at}"`)), `${s.page} ${s.at}`); assert.equal(typeof s.text, "string"); }
  }
});
// 27/12/2026: com a API, a página seguinte ainda carregando desmontava o guia, e ele sumia no primeiro "Próximo".
test("o guia não some enquanto a próxima página carrega", () => {
  assert.match(ler("components/app/AppShell/AppShell.js"), /<Guide area=\{area\} ready=\{ready\}/);
  assert.match(ler("components/app/Guide/Guide.js"), /walking \|\| \(home && ready\)/);
});
test("o guia escreve o prazo e o dia do Pix pela regra, e pula a página que a pessoa não tem", () => {
  const v = { ...rulesNow().values, CONFIRM_UNTIL: 5, PAYOUT_DAY: 2 }, textos = stopsOf("autonomo", getSettings(), v, menu("autonomo")).map((s) => s.text).join(" ");
  assert.match(textos, /5 horas antes/); assert.match(textos, /terça/);
  assert.ok(!stopsOf("empresa", companyStore.get(), v, menu("empresa").filter((i) => i.href !== "/empresa/nova")).some((s) => s.page === "/empresa/nova"));
});
test("o convidado e o cadastro começam pelo guia", () => {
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
// 28/12/2026: o guia do admin mostrava 8 das 27 páginas e abria cada uma sem dizer onde ela fica no menu.
test("o guia passa por todos os itens do menu e acende cada um antes de abrir a página", () => {
  for (const [area, s] of [["autonomo", getSettings()], ["empresa", companyStore.get()], ["admin", {}]]) {
    const itens = menu(area), partes = stopsOf(area, s, rulesNow().values, itens);
    assert.ok(itens.length >= 5, area);
    assert.deepEqual(partes.filter((x) => x.head).map((x) => x.at), itens.map((i) => i.href), area);
    for (const [i, x] of partes.entries()) if (x.head) { assert.ok(!x.page && x.menu && x.text); assert.ok(pathOf(partes[i + 1].page).startsWith(x.at), `${x.at} não abre a página`); }
  }
});
test("o guia do admin passa por toda página que existe", () => {
  const vistas = new Set(stopsOf("admin", {}, rulesNow().values, menu("admin")).filter((s) => s.page).map((s) => pathOf(s.page)));
  assert.deepEqual([...vistas].toSorted(), [...MENU.flatMap((i) => i.pages.filter((p) => p.ready).map((p) => p.href)), "/admin/configuracoes"].toSorted());
});
test("no celular, o que não cabe na barra é mostrado dentro de Mais, e Mais é explicado uma vez", () => {
  const partes = stopsOf("admin", {}, rulesNow().values, menu("admin"), ["/admin/missoes", "/admin/ganho"]);
  assert.equal(partes.filter((s) => s.at === "mais").length, 1);
  assert.deepEqual(partes.filter((s) => s.inMore).map((s) => s.at), ["/admin/missoes", "/admin/ganho"]);
  assert.equal(partes[partes.findIndex((s) => s.at === "mais") + 1].at, "/admin/missoes");
  for (const f of ["app/AppShell/More", "app/AppShell/AppShell"]) assert.match(ler(`components/${f}.js`), /data-guia=\{i/, f);
});
// 28/12/2026: as páginas que ficam em abas abriam sem o guia mostrar onde tocar, e o autônomo e a empresa nem passavam pelas páginas de dentro.
test("antes de cada página de dentro, o guia acende a aba ou o botão que leva a ela", () => {
  const v = { ...rulesNow().values, LIFE: true }, dona = companyStore.get();
  for (const [area, s] of [["autonomo", getSettings()], ["empresa", dona], ["admin", {}]]) {
    const partes = stopsOf(area, s, v, menu(area)), itens = new Set(menu(area).map((i) => i.href)), vistas = new Set();
    for (const [i, x] of partes.entries()) {
      if (x.press) { assert.ok(x.text && x.title && x.at.startsWith("aba:") && x.page, `${area} ${x.title}`); assert.ok(!partes[i + 1].press && partes[i + 1].page !== x.page, `${x.at} não abre nada`); }
      if (!x.page || x.press || vistas.has(x.page)) continue;
      vistas.add(x.page);
      assert.ok(itens.has(x.page) || partes[i - 1].press, `${x.page} abre sem mostrar onde tocar`);
    }
  }
});
test("o guia passa por toda página do autônomo e da empresa, menos a de quem está suspenso", () => {
  const v = { ...rulesNow().values, LIFE: true };
  for (const [area, s] of [["autonomo", getSettings()], ["empresa", companyStore.get()]]) {
    const pasta = new URL(`../../app/${area}/(painel)/`, import.meta.url), donas = readdirSync(pasta, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(new URL(`${d.name}/page.js`, pasta))).map((d) => `/${area}/${d.name}`);
    const vistas = new Set(stopsOf(area, s, v, menu(area)).filter((x) => x.page && !x.press).map((x) => pathOf(x.page)));
    assert.deepEqual([`/${area}`, ...donas].filter((p) => p !== "/autonomo/pausa" && !vistas.has(p)), [], area);
  }
  assert.ok(!stopsOf("autonomo", getSettings(), { ...v, LIFE: false, COMMUNITY: false, SHIRT: false }, menu("autonomo")).some((x) => /vida|comunidade|camiseta/.test(`${x.page} ${x.at}`)), "parte desligada aparece no guia");
});
test("as abas e os botões que o guia acende estão marcados, e trocar o endereço troca a aba de Missões", () => {
  for (const f of ["admin/Kit/Head", "molecules/Segmented/Segmented", "worker/WorkerProfile/About", "app/Settings/Items", "app/Settings/Settings"]) assert.match(ler(`components/${f}.js`), /data-guia=\{`aba:/, f);
  assert.match(ler("components/company/CompanyAccount/CompanyAccount.js"), /data-guia="aba:\/empresa\/documentos"/);
  for (const f of ["worker/WorkerMissions/WorkerMissions", "company/CompanyMissions/CompanyMissions"]) assert.match(ler(`components/${f}.js`), /was\.current !== askedTab/, f);
});
// 28/12/2026: de Sistema não dava para chegar a Primeiros passos, e o guia acendia o título no lugar do botão.
test("Sistema tem o botão que leva a Primeiros passos", () => assert.match(ler("components/admin/AdminSystem/AdminSystem.js"), /href: "\/admin\/comecar"/));
