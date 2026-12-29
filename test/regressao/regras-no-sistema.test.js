/** Sistema, no admin: toda regra tem um lugar, um nome comum e uma frase certa; o que se troca vale para as pessoas; e nada técnico aparece na tela. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { RULE_TOPICS, PLACED } = await import("@/lib/admin/ruleTopics");
const { BY_ROLE, RULE, RULE_LIST, checkRules } = await import("@/lib/ruleList");
const { newRole, ROLE_NAMES, sayRoles } = await import("@/lib/admin/roles");
const { sayRule } = await import("@/lib/admin/units");
const { spread } = await import("@/lib/admin/weights");
const { timeline } = await import("@/lib/admin/changes");
const { CONTENT, LEGAL, contentProblem, phrases, setPhrase, socialUrl } = await import("@/lib/admin/content");
const { DATA_NAMES, keysIn, taxaEscrita, textProblem } = await import("@/lib/admin/textCheck");
const { publishRules, resetRules, rulesHistory, rulesNow } = await import("@/services/rules");
const { configNow, resetConfig } = await import("@/services/config");
const { contentHistory, contentNow, publishContent } = await import("@/services/admin/conteudos");
const g = await import("@/services/admin/gateway");

const all = () => rulesNow().values, TECNICO = /undefined|NaN|\[object|null|[A-Z]{2,}_[A-Z]|[{}<>]/;
const TERMOS = readFileSync(new URL("../../components/admin/AdminSystem/topics/Deadlines.js", import.meta.url), "utf8"), PRAZOS = [...TERMOS.matchAll(/\["([A-Z_]+)", "/g)].map((m) => `TERM_${m[1]}`);

/** A Vida não vai existir: decisão do cliente ("Sem Vida"). A regra segue na API, desligada, e por isso não tem interruptor. */
const SEM_LUGAR = ["LIFE"];
test("toda regra que o admin troca tem um lugar em Sistema, e um só; a Vida não tem nenhum e segue desligada", () => {
  const lugares = [...PLACED.map((r) => r.id), ...PRAZOS].toSorted();
  assert.deepEqual(lugares, [...RULE_LIST.map((r) => r.id).filter((id) => !SEM_LUGAR.includes(id)), "ROLES", "PAY_TO"].toSorted());
  assert.equal(all().LIFE, false); assert(!/\bVida\b/.test(readFileSync(new URL("../../components/admin/AdminSystem/topics.js", import.meta.url), "utf8")));
  assert.deepEqual(Object.keys(ROLE_NAMES).toSorted(), [...BY_ROLE].toSorted(), "dentro da função aparecem as mesmas que a API aceita");
});
test("nome, texto e exemplo na língua de quem lê, no menor, no comum e no maior valor", () => {
  for (const { id, name, text, example, own, hour } of PLACED.filter((r) => !r.own)) {
    const rule = RULE[id], now = all()[id]; assert(name && !own); assert(!TECNICO.test(`${name} ${text}`), id); assert(!/\bvaga|\bPWA\b|Anthor|fraude/i.test(`${name} ${text}`), id);
    const values = rule.options ? rule.options.map(([v]) => v) : Array.isArray(now) ? [now, now.slice(0, 1)] : [rule.min, now, rule.max, rule.min + rule.step].map((n) => (rule.per ? n / rule.per : n));
    for (const v of values) { const say = `${sayRule(rule, v)} ${example?.(v, { ...all(), [id]: v }) ?? ""}`; assert(!TECNICO.test(say), `${id}: ${say}`); assert(!/(^|[^\d,.])1[\s\u00a0](dias|horas|minutos|missões|meses)\b/.test(say), `${id}: ${say}`); if (hour) assert(rule.max <= 24); }
  }
});
test("os limites que uma regra impõe à outra nunca deixam o valor de agora de fora", () => {
  for (const r of PLACED.filter((x) => x.min || x.max)) { const v = all()[r.id]; if (r.show && !r.show(all())) continue; assert(v >= (r.min?.(all()) ?? -Infinity) && v <= (r.max?.(all()) ?? Infinity), r.id); }
  for (const groups of Object.values(RULE_TOPICS)) for (const x of groups) assert(x.rules.length);
});
test("os três pesos da pontuação somam 100 em qualquer toque", () => {
  for (const start of [[50, 30, 20], [100, 0, 0], [0, 0, 100], [34, 33, 33]]) for (let i = 0; i < 3; i++) for (let v = 0; v <= 100; v += 5) { const n = spread(start, i, v); assert.equal(n[0] + n[1] + n[2], 100); assert.equal(n[i], v); assert(n.every((x) => x >= 0)); }
});
test("função: nome, valor, exceção, ordem e função nova viram frases; voltar uma criada só desliga", async () => {
  resetRules(); const antes = all().ROLES, nova = newRole(antes, "Cafeteria & Pão", 21), igual = newRole([...antes, nova], "Cafeteria & Pão", 21); assert.notEqual(nova.id, igual.id);
  const depois = [...antes.map((r) => (r.id === "caixa" ? { ...r, rate: 22, rules: { HOURS_MAX: 6 } } : r)), nova], ditas = sayRoles(antes, depois);
  assert.deepEqual(ditas.map((c) => c.name), ["Operador de caixa: valor da hora", "Operador de caixa: duração máxima", "Cafeteria & Pão"]); assert(!ditas.some((c) => TECNICO.test(`${c.from} ${c.to}`)));
  assert.equal(checkRules({ ...all(), ROLES: depois }, all()), null);
  await publishRules({ base: 1, values: { ROLES: depois }, reason: "Teste" });
  const [v] = timeline(rulesHistory(), [], all(), contentNow); await publishRules({ base: 2, values: v.rules, reason: "Voltar" });
  assert.equal(all().ROLES.find((r) => r.id === nova.id).inactive, true); assert.equal(all().ROLES.find((r) => r.id === "caixa").rate, antes.find((r) => r.id === "caixa").rate); resetRules();
});
test("todo conteúdo começa certo, e todo dado do sistema tem nome comum", () => {
  for (const id of Object.keys(CONTENT)) {
    const v = contentNow(id); assert.equal(contentProblem(id, v, { fees: [10] }), "", id); assert.deepEqual(CONTENT[id].say(v, v), [], id);
    for (const k of new Set(keysIn(JSON.stringify(v)))) assert(DATA_NAMES[k], `${id}: {${k}} sem nome comum`);
  }
});
test("trocar um motivo vale para as pessoas, fica no histórico e volta", async () => {
  const id = "lista.motivos.falta", antes = contentNow(id), depois = [{ ...antes[0], on: false }, ...antes.slice(1), { id: "chuva", name: "Chuva forte", on: true }];
  await publishContent({ base: 0, values: { [id]: depois }, reason: "Pedido de cliente", by: "Stevenson" });
  const naTela = configNow().motivos.falta.map(([i]) => i); assert(naTela.includes("chuva")); assert(!naTela.includes(antes[0].id));
  const [v] = timeline([], contentHistory(), all(), contentNow); assert.equal(v.por, "Stevenson"); assert.deepEqual(v.items.map((c) => c.to), ["Desligado", "Ligado"]);
  await publishContent({ base: 1, values: v.content, reason: "Voltar" }); assert.deepEqual(contentNow(id), antes);
  assert.equal(timeline([], contentHistory(), all(), contentNow)[1].content, null, "o que já voltou não oferece voltar de novo");
  resetConfig(); assert.equal(contentHistory().length, 0, "recomeçar a demonstração apaga as versões junto");
});
test("contato pede senha, recusa número quebrado e aceita só o nome do perfil", async () => {
  const c = contentNow("contatos"); await assert.rejects(publishContent({ values: { contatos: { ...c, whatsapp: "11987654321" } }, reason: "x" }), { code: "pede-senha" });
  assert.match(contentProblem("contatos", { ...c, whatsapp: "123" }, {}), /WhatsApp/); assert.match(contentProblem("contatos", { ...c, redes: { ...c.redes, instagram: "https://exemplo.org/x" } }, {}), /Instagram/);
  await publishContent({ values: { contatos: { ...c, whatsapp: "11987654321", redes: { ...c.redes, instagram: socialUrl("instagram", "@pontouniao") } } }, reason: "Ajuste", password: "qualquer1" });
  assert.equal(configNow().contatos.whatsapp, "5511987654321"); assert.deepEqual(configNow().contatos.redes, [{ rede: "instagram", url: "https://www.instagram.com/pontouniao" }]); resetConfig();
});
test("mudar os termos sobe a versão, conta onde mudou e pede novo aceite", async () => {
  const legal = await import("@/lib/legal/meta"), versao = legal.LEGAL_VERSION, id = `legal.${LEGAL[0][0]}`, doc = contentNow(id), [path, onde, frase] = phrases(doc).at(-1);
  await publishContent({ values: { [id]: setPhrase(doc, path, `${frase} Frase nova.`) }, reason: "Orientação do advogado" });
  assert.notEqual(legal.LEGAL_VERSION, versao); assert(JSON.stringify(legal.legalSince("autonomo", versao)).includes(onde)); resetConfig(); assert.equal(legal.LEGAL_VERSION, versao);
});
test("o texto recusa taxa escrita à mão, sinal de código, acusação e dado apagado", () => {
  assert(taxaEscrita("A empresa paga 10% por cima", [10])); assert(taxaEscrita("São dez por cento de taxa", [10])); assert(!taxaEscrita("A antecipação custa 10%", [10]));
  assert.match(textProblem("Taxa de 12%", { fees: [10, 12] }), /antes de publicar/); assert(textProblem("<b>Oi</b>")); assert(textProblem("Você fraudou", { neutral: true })); assert.match(textProblem("Oi", { keys: ["nome"], need: ["nome"] }), /Nome da pessoa/); assert.equal(textProblem("Oi, {nome}", { keys: ["nome"], need: ["nome"] }), "");
});
test("Efí: segredo não fica guardado, senha errada recusa, e só liga com todos os passos", async () => {
  localStorage.removeItem("ponto.gateway"); const ler = () => JSON.parse(localStorage.getItem("ponto.gateway"));
  const dados = { clientId: "Client_Id_abcd1111", clientSecret: "Client_Secret_super2222", chavePix: "pix@exemplo.com", reserva: 50 };
  await assert.rejects(g.saveGateway({ ...dados, senha: "errada123" }), { code: "senha-incorreta" }); await assert.rejects(g.saveCertificate({ nome: "foto.png", senha: "certa1234" }), { code: "certificado" });
  await g.saveGateway({ ...dados, senha: "certa1234" }); assert(!localStorage.getItem("ponto.gateway").includes("super")); assert(g.missing(ler()).length > 0);
  await g.saveCertificate({ nome: "efi.p12", senha: "certa1234" }); await g.testGateway(); for (const [quem] of g.OPINIONS) await g.saveOpinion({ quem, ok: true, senha: "certa1234" });
  assert.deepEqual(g.missing(ler()), []); await g.saveOpinion({ quem: "advogado", ok: false, senha: "certa1234" }); assert.equal(g.missing(ler()).length, 1);
  assert.equal(all().MONEY_MODE, "manual", "completar os passos não liga nada sozinho"); localStorage.removeItem("ponto.gateway");
});

// 26/12/2026: cursos, dicas e seguro passaram a mudar em Sistema.
test("curso, dica e seguro trocados chegam às telas, e o que não pode sair é recusado", async () => {
  const { APOIO } = await import("@/lib/config/apoio"), { courseStays } = await import("@/lib/admin/content"), { trainingsNow, courseName } = await import("@/components/worker/WorkerTraining/WorkerTraining").catch(() => ({}));
  resetConfig(); const apoio = () => configNow().apoio, cursos = contentNow("cursos");
  await publishContent({ values: { cursos: cursos.map((c) => (c.id === "caixa" ? { ...c, name: "Caixa do dia", minutes: 7 } : c)), dicas: [{ id: "d1", about: "cuidado", title: "Beba água", text: "Leve uma garrafa." }] }, reason: "Ajuste" });
  assert.equal(apoio().cursos.find((c) => c.id === "caixa").minutes, 7); assert.deepEqual(apoio().dicas.map((d) => d.title), ["Beba água"]); assert.deepEqual(apoio().seguro, APOIO.seguro, "o resto continua");
  if (trainingsNow) { assert.equal(courseName("caixa"), "Caixa do dia"); assert.equal(trainingsNow().length, cursos.length); }
  assert.match(contentHistory()[0].mudou.flatMap((m) => m.itens.map((i) => `${i.name}: ${i.from} > ${i.to}`)).join("|"), /quanto tempo leva: 3 minutos > 7 minutos/);
  const s = contentNow("seguro"); await assert.rejects(publishContent({ values: { seguro: { ...s, valendo: true } }, reason: "Ajuste" }), /preencha a seguradora/);
  const pronto = { ...s, valendo: true, dados: [["Seguradora", "Exemplo Seguros"]] }; await assert.rejects(publishContent({ values: { seguro: pronto }, reason: "Ajuste" }), /ainda diz que não está valendo/);
  await publishContent({ values: { seguro: { ...pronto, aviso: "" } }, reason: "Contratado" }); assert.equal(apoio().seguro.valendo, true); assert.equal(apoio().seguro.aviso, "");
  assert.match(CONTENT.cursos.wrong([{ ...cursos[0], points: [] }], {}), /pelo menos uma aula ou um cuidado/); assert.match(CONTENT.dicas.wrong([], {}), /pelo menos uma/); assert.equal(courseStays("caixa", []), true); assert.equal(courseStays("novo", []), false); assert.equal(courseStays("novo", [{ id: "novo", training: true }]), true);
  resetConfig(); assert.deepEqual(apoio(), APOIO);
});
test("donos: senha, o último não sai, conta desativada não entra, e quem deixou de ser dono não muda mais", async () => {
  const o = await import("@/services/admin/owners"), { adminNow } = await import("@/services/admin/store"), senha = "certa1234"; localStorage.removeItem("ponto.donos");
  await assert.rejects(o.setOwner({ id: "a1", dono: false, senha }), { code: "ultimo-dono" }); await assert.rejects(o.setOwner({ id: "a4", dono: true, senha }), { code: "conta-desativada" });
  await assert.rejects(o.setOwner({ id: "a2", dono: true, senha: "" }), { code: "pede-senha" }); await assert.rejects(o.setOwner({ id: "a2", dono: true, senha: "errada123" }), { code: "senha-incorreta" });
  assert.equal((await o.setOwner({ id: "a2", dono: true, senha })).filter((c) => c.dono).length, 2); assert.equal(adminNow().acoes[0].acao, "equipe.dono.dar");
  await o.setOwner({ id: "a1", dono: false, senha }); await assert.rejects(o.setOwner({ id: "a1", dono: true, senha }), { code: "so-o-dono" }); localStorage.removeItem("ponto.donos");
});
test("Efí: dados recusados não contam como teste feito", async () => {
  resetConfig(); const senha = "certa1234", dados = { clientSecret: "segredo-2", chavePix: "pix@exemplo.com", reserva: 50, senha };
  await g.saveGateway({ ...dados, clientId: "cliente-erro" }); await g.saveCertificate({ nome: "x.p12", senha }); assert.equal(await g.testGateway(), false);
  const visto = JSON.parse(localStorage.getItem("ponto.gateway")); assert.equal(g.testOk(visto), false); assert(g.missing(visto).includes("Testar a conexão"));
  await g.saveGateway({ ...dados, clientId: "cliente-1111" }); assert.equal(await g.testGateway(), true); resetConfig();
});

// 26/12/2026: "Outro" desligava na tela, e a API recusa: a pessoa ficaria sem saída.
test("o Outro não desliga, nas mesmas listas da API", async () => {
  const { FIXOS } = await import(new URL("../../../Ponto-Uniao--API/src/config/conteudo/listas.js", import.meta.url));
  for (const grupo of ["motivos", "opcoes"]) for (const [k, ids] of Object.entries(FIXOS[grupo])) assert.equal(contentNow(`lista.${grupo}.${k}`).filter((i) => i.fixed).length, ids.length, `${grupo}.${k}`);
});

// 26/12/2026: a folha pedia a senha para ligar a Efí, e a demonstração aceitava a errada.
test("as regras que pedem senha são as da API, e a senha errada não liga o automático", async () => {
  const { SO_DONO } = await import(new URL("../../../Ponto-Uniao--API/src/features/regras/regras.constants.js", import.meta.url)), { RULE, WITH_PASSWORD } = await import("@/lib/ruleList"), { publishRules, rulesNow } = await import("@/services/rules");
  assert.deepEqual(WITH_PASSWORD.map((id) => RULE[id].api).sort(), [...SO_DONO, "RECEBER"].sort());
  const { version, values } = rulesNow(); await assert.rejects(publishRules({ base: version, values: { TEAM_SESSION_HOURS: values.TEAM_SESSION_HOURS + 1 }, reason: "Teste", password: "errada123" }), { code: "senha-incorreta" }); assert.equal(rulesNow().version, version);
});
