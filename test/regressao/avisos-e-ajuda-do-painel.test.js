/**
 * 25/12/2026: desligar o sino, ou uma escolha, escondia até o Pix enviado e as horas para confirmar; e assuntos, pedidos sobre os dados e o texto da conta bloqueada eram fixos nas folhas.
 * Causa: cada folha tinha a própria lista, e o sino não separava o que é obrigatório. Os valores vêm de lib/config, iguais aos da API.
 */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar } from "../apoio/relogio.js";

parar();
const aparelho = ligarAparelho();
const { getSnapshot, resetDemo } = await import("@/services/missions"), { notices } = await import("@/lib/worker"), { companyNotices, ownMissions } = await import("@/lib/company");
const { companyStore, workerStore } = await import("@/services/settings"), { configNow, publishConfig, resetConfig } = await import("@/services/config");
const { blockedAs, blockedWhy, FREE, pauseShop, resumeShop } = await import("@/lib/blocked"), { allowed } = await import("@/lib/push/messages");
const { default: TOPICS, withNotices } = await import("@/components/app/Settings/topics");

beforeEach(() => { parar(); aparelho.localStorage.clear(); resetConfig(); resetDemo(); workerStore.clear(); companyStore.clear(); });
const tipos = (l) => [...new Set(l.map((x) => x.id.match(/^[a-z]+/)[0]))].sort();
const doAutonomo = (s) => { const d = getSnapshot(); return notices(d, { ...workerStore.get(), ...s }, d.missions.map((m) => ({ ...m, km: 1 }))); };
const semCanal = (area, ids, fora) => { const a = configNow().avisos[area]; return { avisos: { [area]: { ...a, escolhas: Object.fromEntries(Object.entries(a.escolhas).map(([id, e]) => [id, ids.includes(id) ? { ...e, canais: e.canais.filter((c) => !fora.includes(c)) } : e])) } } }; };

test("sino desligado: dinheiro continua, e o resto some; ligado, volta tudo", () => {
  const tudo = tipos(doAutonomo({})), so = tipos(doAutonomo({ canalApp: false, pagamentos: false }));
  assert.ok(tudo.includes("vaga") && tudo.includes("pago"), tudo.join()); assert.ok(so.includes("pago") && !so.includes("vaga") && !so.includes("presenca") && !so.includes("abriu"), so.join());
});
test("empresa: horas para confirmar e limite ficam mesmo com tudo desligado; chegada e lugar vazio não", () => {
  const d = getSnapshot(), s = { ...companyStore.get(), canalApp: false, vagas: false, chegadas: false, horas: false, faturas: false, limite: "1" };
  assert.deepEqual(tipos(companyNotices(ownMissions(d.missions, s.unidades), s, null, d.day)), ["am", "hm", "l", "sm"]); // horários informados, horas, limite e sem check-in
});
test("o que a equipe desligou não aparece no sino, no celular nem em Configurações", () => {
  publishConfig(semCanal("autonomo", ["perto"], ["sino", "celular", "email"])); const { avisos } = configNow();
  assert.ok(!tipos(doAutonomo({})).includes("vaga")); assert.equal(allowed("autonomo", "perto", { canalCelular: true, perto: true }, 12, avisos), false); assert.equal(allowed("autonomo", "pix", { canalCelular: true, pagamentos: true }, 12, avisos), true);
  publishConfig({ avisos: { autonomo: { ...avisos.autonomo, canais: ["sino"] } } });
  const itens = (l) => l.find((t) => t.id === "avisos").groups.flatMap((g) => g.items.map((i) => i.id));
  assert.ok(itens(TOPICS).includes("canalEmail") && !itens(TOPICS).includes("canalWhats")); assert.ok(!itens(withNotices(TOPICS, configNow().avisos, "autonomo")).includes("canalEmail"));
});
test("bloqueada: vale o texto do dia do bloqueio, também depois de desativar e reativar", () => {
  const bloqueio = blockedAs("equipe", "Endereço em análise", "2026-12-01T10:00:00.000Z"), antigo = blockedWhy([], bloqueio, "2026-12-09").text;
  publishConfig({ bloqueio: { equipe: "Publicar está parado. {motivo} Escreva para o suporte.", motivo: "Por quê: {texto}" } });
  assert.equal(blockedWhy([], bloqueio, "2026-12-09").text, antigo);
  const depois = blockedAs("equipe", "Custa $& e $1"); parar(1000); const novo = blockedWhy([], { ...depois, bloqueadoEm: "2099-01-01T00:00:00.000Z" }, "2026-12-09").text;
  assert.equal(novo, "Publicar está parado. Por quê: Custa $& e $1. Escreva para o suporte.");
  const volta = resumeShop({ ...bloqueio, ...pauseShop(bloqueio, "x") }, [], "2026-12-09"); assert.equal(blockedWhy([], volta, "2026-12-09").text, antigo); assert.equal(FREE.bloqueadoEm, "");
});
test("lista quebrada não deixa a pessoa sem assunto, sem pedido e sem prazo", () => {
  publishConfig({ suporte: { assuntos: { autonomo: { suporte: [], problema: ["Só um"] } }, situacoes: { enviado: "" } }, lgpd: { pedidos: [{ id: "x" }] }, limites: { prazoDosDados: 0 }, bloqueio: { divida: "" }, avisos: { empresa: "nada" } });
  const c = configNow(); assert.deepEqual(c.suporte.assuntos.autonomo.problema, ["Só um"]); assert.ok(c.suporte.assuntos.autonomo.suporte.length && c.suporte.assuntos.empresa.suporte.length && c.suporte.situacoes.enviado);
  assert.equal(c.lgpd.pedidos.length, 6); assert.equal(c.limites.prazoDosDados, 15); assert.ok(c.bloqueio.divida && c.avisos.empresa.escolhas.horas.canais.length);
});
test("documentos do autônomo: o novo do painel aparece, o desligado some, e o já enviado continua", async () => {
  const { documentsOf } = await import("@/components/worker/WorkerProfile/content"), [rg, selfie, casa, curso] = configNow().documentos.autonomo;
  publishConfig({ documentos: { autonomo: [rg, selfie, { ...casa, ligado: false }, { ...curso, ligado: false }, { id: "mei", name: "Certificado MEI", hint: "O do ano.", ligado: true }] } });
  const lista = (enviados) => documentsOf(configNow().documentos.autonomo, enviados).map((d) => `${d.id}:${d.state}`);
  assert.deepEqual(lista({}), ["identidade:ok", "selfie:ok", "endereco:ok", "mei:falta"]); assert.ok(lista({ alimentos: "analise" }).includes("alimentos:falta"));
});
/** 25/12/2026: os obrigatórios passavam por cima do papel, e o gerente via o limite do mês da empresa. */
test("sino da empresa: o papel esconde o que a pessoa não pode ver, mesmo sendo obrigatório", () => {
  const d = getSnapshot(), sai = (papel) => { const s = { ...companyStore.get(), limite: "1", quem: "g", gestores: [{ id: "g", nome: "Rui", papel, unidade: "" }] }; return tipos(companyNotices(ownMissions(d.missions, s.unidades), s, null, d.day)); };
  assert.ok(sai("dono").includes("l") && sai("dono").includes("hm")); assert.ok(sai("gerente").includes("hm") && !sai("gerente").includes("l")); assert.ok(sai("financeiro").includes("l") && !sai("financeiro").includes("hm"));
});
/** 25/12/2026: o limite é da empresa toda. Quem cuida de uma unidade não compara com ele, e campo que a API não manda não vira "limite zero passou". */
test("limite do mês: só o dinheiro da empresa toda vê; sem o campo, nada quebra", async () => {
  const { limitOf } = await import("@/lib/company"), d = getSnapshot(), de = (papel, unidade, limite) => ({ ...companyStore.get(), limite, quem: "g", gestores: [{ id: "g", nome: "Rui", papel, unidade }] });
  const sino = (s) => tipos(companyNotices(ownMissions(d.missions, s.unidades), s, null, d.day)).includes("l");
  for (const [papel, unidade, limite, valor] of [["dono", "", "1", 1], ["financeiro", "", "1", 1], ["financeiro", "Centro", "1", 0], ["gerente", "", "1", 0], ["dono", "", "0", 0], ["financeiro", "Centro", undefined, 0], ["dono", "", undefined, 0]]) { const s = de(papel, unidade, limite); assert.equal(limitOf(s), valor); assert.equal(sino(s), valor > 0); }
});
