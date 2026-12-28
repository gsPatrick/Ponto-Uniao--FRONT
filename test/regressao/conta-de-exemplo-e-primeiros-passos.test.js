/** O guia mostra uma conta de exemplo e nunca mexe na da pessoa. O admin tem o guia dele e a lista do que preencher do zero. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, test } from "node:test";
import { stopsOf } from "@/components/app/Guide/stops";
import { adminItems } from "@/lib/admin/menu";
import { CONTENT } from "@/lib/admin/content";
import { missingOf, startOf } from "@/lib/admin/start";
import arrumar from "@/lib/config/arrumar";
import INICIAL from "@/lib/config/inicial";
import { getSnapshot, toggleFavorite } from "@/services/missions";
import { addressLine, readCompany } from "@/services/admin/receita";
import { rulesNow } from "@/services/rules";
import { sampleOn, setSample } from "@/services/sample";
import { adminStore, companyStore, workerStore } from "@/services/settings";

const ler = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const guardado = new Map();
globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)), removeItem: (k) => guardado.delete(k) };
afterEach(() => setSample(false));

test("no exemplo, salvar não muda a conta da pessoa, e ao sair ela volta igual", () => {
  workerStore.save({ apelido: "Bia", meta: 777, tema: "tarde" });
  const antes = workerStore.get();
  setSample(true);
  assert.equal(workerStore.get().apelido, "Marina Alves"); assert.notEqual(workerStore.get().meta, 777);
  assert.equal(workerStore.get().tema, "tarde", "a aparência continua a da pessoa");
  assert.equal(workerStore.get(), workerStore.get(), "o mesmo objeto, para a tela não redesenhar sem parar");
  workerStore.save({ meta: 1 }); workerStore.set("apelido", "Outra");
  setSample(false);
  assert.deepEqual(workerStore.get(), antes);
});
test("no exemplo há missões para mostrar, e nenhuma ação fica gravada", () => {
  const antes = JSON.stringify(getSnapshot().missions);
  setSample(true);
  const s = getSnapshot(); assert.ok(s.missions.length > 3); assert.equal(getSnapshot(), s);
  try { toggleFavorite("qualquer"); } catch {}
  assert.equal(getSnapshot(), s);
  setSample(false);
  assert.equal(JSON.stringify(getSnapshot().missions), antes);
});
test("o gestor vê o exemplo com o papel dele", () => {
  const quem = companyStore.get().quem, gestores = companyStore.get().gestores;
  companyStore.save({ gestores: gestores.map((g) => (g.id === quem ? { ...g, papel: "financeiro" } : g)) });
  setSample(true); const c = companyStore.get(); assert.equal(c.gestores.find((g) => g.id === c.quem).papel, "financeiro");
  setSample(false); companyStore.save({ gestores });
});
test("o guia avisa antes e desliga o exemplo ao terminar, pular ou sair da página", () => {
  const tour = ler("components/app/Guide/Tour.js");
  assert.match(tour, /conta de exemplo\. Os nomes e os valores não são de verdade/); assert.match(tour, /onDone = \(\) => \{ setSample\(false\)/);
  assert.match(ler("components/app/Guide/Guide.js"), /useEffect\(\(\) => \(\) => setSample\(false\), \[\]\)/);
  assert.match(ler("services/live/ligar.js"), /if \(sampleOn\(\)\) return watch\(Promise\.reject/); assert.equal(sampleOn(), false);
});
const ONDE = { "/admin/relatorios": "app/Reports/Reports", "/admin": "admin/AdminHome/Agenda", "/admin/ganho": "admin/AdminMoney/AdminGain", "/admin/sistema": "app/Settings/Settings", "/admin/configuracoes": "app/Settings/Settings", "/admin/comecar": "admin/AdminStart/AdminStart", "/admin/efi": "app/Page/Page", "/admin/uso": "app/Page/Page" };
const ITENS = [...adminItems(), { href: "/admin/configuracoes", name: "Configurações", icon: "settings" }];
test("cada parte do guia do admin existe na página", () => {
  const partes = stopsOf("admin", adminStore.get(), rulesNow().values, ITENS).filter((s) => s.page && !s.press); assert.ok(partes.length >= 27);
  for (const s of partes) assert.ok(ler(`components/${ONDE[s.page] || "admin/Kit/List"}.js`).includes(`data-guia="${s.at}"`), s.page);
});
const base = arrumar(INICIAL), ver = (trocas = {}) => (id) => trocas[id] ?? CONTENT[id].first(base);
test("do zero falta tudo que é obrigatório, e preencher tira da lista", () => {
  const v = { ...rulesNow().values, PAY_TO: { chave: "", titular: "", banco: "", instrucao: "" }, MONEY_MODE: "manual" }, falta = (see, vals, ok) => missingOf(startOf(see, vals, ok)).map((x) => x.id);
  const vazio = ver({ empresa: { ...ver()("empresa"), razao: "", cnpj: "", endereco: "" }, contatos: { ...ver()("contatos"), whatsapp: "", email: "", telefone: "" }, privacidade: { ...ver()("privacidade"), encarregado: "", email: "" } });
  assert.deepEqual(falta(vazio, v), ["empresa", "contato", "dados", "pix", "taxas", "valores", "termos", "advogado"]);
  const cheio = ver({ empresa: { razao: "R", cnpj: "1", endereco: "E" }, contatos: { whatsapp: "5511900000000", email: "s@exemplo.com", horario: "Segunda, das 9h às 18h" }, privacidade: { encarregado: "A", email: "a@exemplo.com" } });
  assert.deepEqual(falta(cheio, { ...v, PAY_TO: { chave: "a@exemplo.com", titular: "A", banco: "Inter" } }, ["taxas", "valores"]), ["termos", "advogado"]);
});
// 28/12/2026: com 15 funções, "Está certo" ficava no fim da lista, longe do dedo.
test("as perguntas do admin deixam os botões à vista no celular", () => assert.match(ler("components/admin/AdminStart/StartSetup.js"), /shell\.acts\} \$\{bar\.stick/));
// 28/12/2026: a razão social vinha antes do CNPJ, e a pessoa escrevia o que a Receita já sabe.
test("o CNPJ vem primeiro e preenche o nome e o endereço, sem apagar o que não veio", () => {
  const campos = ler("components/admin/AdminSystem/topics/CompanyFields.js"); assert.ok(campos.indexOf('id="cnpj"') < campos.indexOf('id="razao"'));
  for (const f of ["AdminStart/StartSetup", "AdminSystem/topics/Contacts"]) assert.match(ler(`components/admin/${f}.js`), /<CompanyFields /, f);
  const endereco = { rua: "Rua A", numero: "10", complemento: "", bairro: "Centro", cidade: "Salvador", uf: "BA", cep: "40000000" };
  assert.equal(addressLine(endereco), "Rua A, 10, Centro, Salvador, BA, CEP 40000-000");
  assert.deepEqual(readCompany({ razao: "Loja Ltda", ativa: false, situacao: "baixada", endereco }), { found: true, fill: { razao: "Loja Ltda", endereco: addressLine(endereco) }, closed: "baixada" });
  for (const r of [null, {}, [], { razao: null, endereco: null }, { razao: 5 === 6, endereco: { cidade: "Salvador" } }]) assert.deepEqual(readCompany(r), { found: false, fill: {}, closed: "" });
});
