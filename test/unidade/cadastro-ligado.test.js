/** O cadastro e o convite com a API ligada, sem navegador: o que a tela lê, o que é mandado e cada recusa. A API aqui é uma função. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";

process.env.NEXT_PUBLIC_API = "sim";
ligarAparelho();
const eventos = [];
globalThis.document = Object.assign(new EventTarget(), { hidden: false, documentElement: { dataset: {} } });
Object.assign(window.location, { pathname: "/cadastro", search: "", replace: (p) => { eventos.push(["foi", p]); } });
window.addEventListener("sessao", () => { eventos.push(["sessao"]); });
const base = await import("../../services/live/base.js"), { findCep, workerDraft, companyDraft } = await import("../../services/onboarding.js");
const { acceptInvite, inviteState } = await import("../../services/invite.js"), { signupDocs, neededPapers } = await import("../../lib/docs.js"), { companyStore } = await import("../../services/settings.js"), { getTrouble } = await import("../../services/trouble.js");

let feitos, responde, conta;
const json = (corpo, status = 200) => new Response(status === 204 ? null : JSON.stringify(corpo), { status });
const nao = (error, status, extra) => json({ error, message: `Motivo de ${error}.`, ...extra }, status);
globalThis.fetch = async (url, { method = "GET", headers = {}, body } = {}) => {
  if (String(url).startsWith("data:")) return new Response(new Blob(["foto"], { type: "image/jpeg" }));
  const pedido = `${method} ${String(url).replace("/api/v1", "")}`, corpo = body instanceof Blob ? body : body && JSON.parse(body);
  feitos.push({ pedido, headers, corpo });
  const r = await responde?.(pedido, corpo); if (r) return r;
  if (pedido === "GET /cadastro") return json(conta);
  if (pedido === "PATCH /cadastro") { const { max, ...d } = corpo; Object.assign(conta, d, max !== undefined && { max: Math.max(conta.max, max) }); return json(conta); }
  if (pedido === "POST /cadastro/arquivos") return json({ id: "a1", enviarPara: "/v1/arquivos/a1/conteudo", metodo: "PUT", maximoMb: 1 });
  if (pedido === "PUT /arquivos/a1/conteudo") { conta.arquivos = { frente: { id: "a1", papel: "frente", em: "2026-12-09T10:00:00Z" } }; return json({}); }
  if (pedido === "POST /cadastro/enviar") { Object.assign(conta, { status: "analise", enviadoEm: "2026-12-09T10:00:00Z" }); return json(conta); }
  return json({});
};
const pedidos = (p) => feitos.filter((f) => f.pedido === p);
const ir = (pathname, search = "") => Object.assign(window.location, { pathname, search });
const abrir = (draft = workerDraft, area = "autonomo") => base.refresh(area).then(() => draft.get());
beforeEach(() => {
  ir("/cadastro"); base.forgetAll(); localStorage.clear(); sessionStorage.clear(); workerDraft.clear(); companyDraft.clear(); feitos = []; eventos.length = 0; responde = null;
  conta = { tipo: "autonomo", status: "dados", max: 0, email: "ana@exemplo.com", nome: "Ana Souza", cpf: "•••.982.247-••", documentos: [{ id: "identidade", nome: "Documento com foto", ajuda: "", texto: "", soFoto: false, exigido: true, papeis: ["frente", "verso"] }], itens: [], motivo: "", motivos: {}, corrigir: [], revisao: false, enviadoEm: null, decididoEm: null, arquivos: {} };
});

test("antes da resposta a tela espera, e depois tem o rascunho inteiro, com o que falta no valor vazio", async () => {
  assert.equal(workerDraft.get().status, "carregando");
  const d = await abrir(); assert.deepEqual([d.status, d.nome, d.mae, d.pixTipo, d.pixCelular, d.enviadoEm], ["dados", "Ana Souza", "", "cpf", null, ""]);
  assert.equal(workerDraft.get(), d, "o mesmo objeto enquanto nada muda");
});
test("campo nulo em qualquer lugar vira o vazio da tela", async () => {
  conta = { ...conta, ...Object.fromEntries(["nome", "celular", "arquivos", "itens", "corrigir", "motivos", "max", "documentos", "funcoes", "dias", "motivo"].map((k) => [k, null])) };
  const d = await abrir(); assert.deepEqual([d.nome, d.celular, d.arquivos, d.itens, d.corrigir, d.motivos, d.max, d.funcoes, d.dias, d.motivo], ["", "", {}, [], [], {}, 0, [], [], ""]);
  assert.ok(neededPapers("autonomo", d).includes("selfie"), "sem a lista da API, vale a da configuração");
});
test("o que a pessoa digita vale na hora, só vai em Continuar, e a leitura nova não apaga", async () => {
  await abrir(); workerDraft.save({ celular: "(11) 90000-0000" }); assert.equal(workerDraft.get().celular, "(11) 90000-0000"); assert.equal(pedidos("PATCH /cadastro").length, 0);
  await base.refresh("autonomo"); assert.equal(workerDraft.get().celular, "(11) 90000-0000");
  await workerDraft.saveStep({ max: 1 }); assert.deepEqual(pedidos("PATCH /cadastro")[0].corpo, { celular: "(11) 90000-0000", max: 1 }); assert.equal(workerDraft.get().max, 1);
  await workerDraft.saveStep({ max: 2 }); assert.deepEqual(pedidos("PATCH /cadastro")[1].corpo, { max: 2 }, "o que a API já tem não vai de novo");
});
test("a API recusou a etapa: o que foi escrito fica, e o erro chega à tela com o campo", async () => {
  await abrir(); workerDraft.save({ nome: "Ana" }); responde = (p) => (p.startsWith("PATCH") ? nao("dado-invalido", 400, { campo: "nome" }) : null);
  await assert.rejects(workerDraft.saveStep({ max: 1 }), { code: "dado-invalido", campo: "nome", message: "Motivo de dado-invalido." });
  assert.deepEqual([workerDraft.get().nome, workerDraft.get().max], ["Ana", 0]);
});
test("o CPF escondido nunca volta para a API, e o digitado nunca fica no aparelho", async () => {
  ir("/cadastro/empresa"); conta = { ...conta, tipo: "empresa", respCpf: "•••.982.247-••" }; await abrir(companyDraft, "empresa");
  companyDraft.save({ respCpf: "•••.982.247-••", respNome: "Sônia Prates" }); await companyDraft.saveStep({ max: 1 }); assert.deepEqual(pedidos("PATCH /cadastro")[0].corpo, { respNome: "Sônia Prates", max: 1 });
  companyDraft.save({ respCpf: "529.982.247-25", telefone: "(11) 3000-0000" }); assert.doesNotMatch(JSON.stringify([...Array(sessionStorage.length)].map((_, i) => sessionStorage.getItem(sessionStorage.key(i)))), /529/);
  await companyDraft.saveStep({ max: 2 }); assert.equal(pedidos("PATCH /cadastro")[1].corpo.respCpf, "529.982.247-25");
});
test("rascunho de outra conta na mesma aba não aparece nem é mandado", async () => {
  await abrir(); workerDraft.save({ mae: "Maria Souza" }); conta = { ...conta, email: "outra@exemplo.com", nome: "Rui Tavares" };
  assert.deepEqual([(await abrir()).mae, workerDraft.get().nome], ["", "Rui Tavares"]);
});
test("o que a pessoa pôs ao criar a conta completa o rascunho novo, e nunca o de quem já começou", async () => {
  ir("/entrar"); companyDraft.start({ email: "loja@exemplo.com", nome: "Mercado Modelo", rua: "Praça da Sé" }); companyDraft.save({ status: "dados" }); assert.equal(feitos.length, 0);
  ir("/cadastro/empresa"); conta = { ...conta, tipo: "empresa", email: "loja@exemplo.com", nome: "", rua: "" };
  const d = await abrir(companyDraft, "empresa"); assert.deepEqual([d.nome, d.rua, d.status], ["Mercado Modelo", "Praça da Sé", "dados"]);
  await companyDraft.saveStep({ max: 1 }); assert.deepEqual(pedidos("PATCH /cadastro")[0].corpo, { nome: "Mercado Modelo", rua: "Praça da Sé", max: 1 });
});
test("arquivo: pede o lugar, manda o conteúdo como está e lê o que chegou; grande demais nem sai", async () => {
  await abrir(); await workerDraft.sendFile("frente", { src: "data:image/jpeg;base64,AAAA" });
  assert.deepEqual(feitos.slice(1).map((f) => f.pedido), ["POST /cadastro/arquivos", "PUT /arquivos/a1/conteudo", "GET /cadastro"]); assert.equal(feitos[2].headers["Content-Type"], "image/jpeg"); assert.ok(workerDraft.get().arquivos.frente);
  await assert.rejects(workerDraft.sendFile("verso", { file: new Blob([new Uint8Array(2 ** 20 + 1)], { type: "application/pdf" }) }), { status: 400, message: "O arquivo passa de 1 MB. Escolha um menor." });
});
test("os documentos pedidos são os do dia em que a pessoa começou, e a procuração entra quando ela a marca", async () => {
  ir("/cadastro/empresa"); conta = { ...conta, tipo: "empresa", documentos: [{ id: "responsavel", nome: "Documento do responsável", exigido: true, papeis: ["frente", "verso"] }, { id: "alvara", nome: "Alvará", exigido: true, papeis: ["doc:alvara"] }] };
  await abrir(companyDraft, "empresa"); assert.deepEqual(neededPapers("empresa", companyDraft.get()), ["frente", "verso", "doc:alvara"]);
  companyDraft.save({ vinculo: "procurador" }); assert.ok(signupDocs("empresa", companyDraft.get()).some((x) => x.id === "procuracao"));
});
test("enviar manda o que faltava e fecha o rascunho; pedir revisão vai e volta", async () => {
  await abrir(); workerDraft.save({ mae: "Maria Souza" }); await workerDraft.submit(); assert.deepEqual(feitos.slice(1).map((f) => f.pedido), ["PATCH /cadastro", "POST /cadastro/enviar"]);
  assert.equal(workerDraft.get().status, "analise"); assert.equal(sessionStorage.length, 0);
  await workerDraft.review(true); await workerDraft.review(false); assert.deepEqual(feitos.slice(-2).map((f) => f.pedido), ["POST /cadastro/revisao", "DELETE /cadastro/revisao"]);
});
test("recusado: corrigir cadastro reabre as etapas sem depender de resposta", async () => {
  conta.status = "recusado"; await abrir(); workerDraft.save({ status: "dados", max: 6, revisao: false }); assert.deepEqual([workerDraft.get().status, workerDraft.get().max], ["dados", 6]);
  await workerDraft.saveStep({ max: 6 }); assert.deepEqual([pedidos("PATCH /cadastro")[0].corpo, workerDraft.get().status], [{ max: 6 }, "dados"]);
});
test("sem sessão ou sem cadastro volta para a entrada; vencida no meio, avisa; fora do ar, oferece tentar", async () => {
  for (const [erro, status] of [["sem-sessao", 401], ["nao-existe", 404]]) { workerDraft.clear(); responde = () => nao(erro, status); assert.equal(await abrir(), null, erro); }
  responde = null; workerDraft.clear(); await abrir(); responde = () => nao("sem-sessao", 401); assert.equal((await abrir()).status, "dados"); assert.deepEqual(eventos, [["sessao"]]);
  base.forgetAll(); workerDraft.clear(); responde = () => nao("fora-do-ar", 503); await abrir(); assert.equal(getTrouble(), "carregar"); responde = null; assert.equal((await abrir()).status, "dados"); assert.equal(getTrouble(), "");
});
test("CEP: não existe e muitas consultas são ditos; fora do ar deixa escrever à mão", async () => {
  for (const status of [404, 429]) { responde = () => nao("x", status); await assert.rejects(findCep("01001-000"), { status }); }
  for (const status of [500, 502]) { responde = () => nao("x", status); assert.equal(await findCep("01001-000"), null); } assert.equal(feitos[0].pedido, "GET /cep/01001000");
});

const CONVITE = { situacao: "aberto", foto: "/v1/fotos/convite/t1/128", empresa: "Mercado Modelo", papel: "gerente", unidade: "Centro", nome: "Rui Tavares", email: "ru•••@exemplo.com" };
const convite = async (resposta) => { ir("/convite", "?g=t1"); responde = (p) => (p === "GET /convites/t1" ? resposta() : null); base.forgetAll(); await base.refresh("empresa"); return inviteState("t1", companyStore.get().gestores.find((g) => g.id === "t1")); };
test("convite: cada situação da API vira a da tela, e a desconhecida diz que não achou", async () => {
  assert.equal(await convite(() => json(CONVITE)), "aberto"); const { nome, foto, unidades, gestores } = companyStore.get();
  assert.deepEqual([nome, foto, unidades[0].nome, gestores[0].papel, gestores[0].email], ["Mercado Modelo", "/api/v1/fotos/convite/t1/128", "Centro", "gerente", "ru•••@exemplo.com"]);
  for (const s of ["usado", "vencido", "cancelado", "invalido"]) assert.equal(await convite(() => json({ situacao: s })), s);
  assert.equal(await convite(() => json({ situacao: "situacao-nova" })), "invalido"); assert.equal(await convite(() => json({ ...CONVITE, temConta: true })), "temConta");
});
test("aceitar: manda nome, senha e a versão dos termos; a recusa troca a tela pela situação certa", async () => {
  const aceitar = () => acceptInvite({ id: "t1", name: "Rui Tavares", password: "senha-boa-1", acceptedVersion: "1.0" });
  for (const [erro, status, fica] of [["convite-usado", 409, "usado"], ["convite-vencido", 410, "vencido"], ["convite-cancelado", 410, "cancelado"], ["nao-existe", 404, "invalido"], ["email-ocupado", 409, "temConta"], ["interno", 500, "aberto"], ["dado-invalido", 400, "aberto"]]) {
    await convite(() => json(CONVITE)); responde = (p) => (p.startsWith("POST") ? nao(erro, status) : null); await assert.rejects(aceitar(), { code: erro }); assert.equal(inviteState("t1", {}), fica, erro);
  }
  await convite(() => json(CONVITE)); responde = null; await aceitar(); assert.deepEqual(pedidos("POST /convites/t1/aceitar").at(-1).corpo, { nome: "Rui Tavares", senha: "senha-boa-1", aceite: "1.0" });
});
const { checkCnpj, checkCpf, login, verifyCode } = await import("../../services/auth.js");
test("entrar: resposta vazia ou área desconhecida é falha, nunca entrada; a do admin e as das duas contas chegam com os nomes da tela", async () => {
  const entrar = (corpo) => { responde = () => json(corpo); return login({ email: "a@b.com", password: "x" }); };
  for (const corpo of [{}, null, { tipo: null }, { tipo: "parceiro" }, { escolher: [] }, { escolher: ["equipe"] }]) await assert.rejects(entrar(corpo), { code: "resposta-invalida" });
  assert.equal((await entrar({ tipo: "equipe", destino: "area" })).tipo, "admin"); assert.deepEqual(await entrar({ escolher: ["autonomo", "equipe", "empresa"] }), { escolher: ["autonomo", "empresa"] });
  assert.deepEqual([await entrar({ duasEtapas: true }), await entrar({ confirmarEmail: true })], [{ duasEtapas: true }, { confirmarEmail: true }]);
  responde = () => json({}); await assert.rejects(verifyCode({ email: "a@b.com", code: "123456", reason: "senha" }), { code: "resposta-invalida" });
});
test("CPF e CNPJ: falha da rede ou da API pergunta de novo sozinha; sem a consulta, a pessoa escreve o nome", async () => {
  responde = () => nao("interno", 500); await assert.rejects(checkCpf("529.982.247-25"), { wait: 5000 }); assert.equal(await checkCnpj("1"), null);
  responde = () => nao("cpf-ocupado", 409); await assert.rejects(checkCpf("1"), (e) => e.wait === undefined);
  responde = () => { throw new TypeError("sem rede"); }; await assert.rejects(checkCnpj("1"), { code: "sem-rede", wait: 5000 });
  responde = () => json({ razao: "Mercado Modelo Ltda.", fantasia: null, endereco: null }); const r = await checkCnpj("1"); assert.deepEqual([r.fantasia, r.endereco.rua], ["", ""]); responde = () => json({}); assert.equal(await checkCnpj("1"), null);
});
test("CEP sem cidade não trava os campos vazios", async () => { for (const corpo of [{}, { rua: "Praça da Sé", cidade: null, uf: "SP" }]) { responde = () => json(corpo); assert.equal(await findCep("01001-000"), null); } responde = () => json({ cidade: "São Paulo", uf: "SP" }); assert.deepEqual(await findCep("01001-000"), { rua: "", bairro: "", cidade: "São Paulo", uf: "SP" }); });
