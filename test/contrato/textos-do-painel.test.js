/** Os e-mails, avisos, motivos de recusa e checagens de texto do painel são os mesmos da API: o admin não edita uma cópia velha. */
import assert from "node:assert/strict";
import { test } from "node:test";
import AVISOS from "@/lib/admin/textos/avisos";
import EMAILS from "@/lib/admin/textos/emails";
import RECUSAS from "@/lib/admin/textos/recusas";
import { CONTENT, TEAM_LISTS } from "@/lib/admin/content";
import { acusa, taxaEscrita, temCodigo, temSegredo } from "@/lib/admin/textCheck";

const API = new URL("../../../Ponto-Uniao--API/src/", import.meta.url), igual = (a, b, m) => assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)), m);
test("e-mails e avisos iguais aos da API", async () => {
  const e = (await import(new URL("config/conteudo/emails.js", API))).EMAILS, a = (await import(new URL("config/conteudo/avisos.js", API))).AVISOS;
  assert.deepEqual(Object.keys(EMAILS).toSorted(), Object.keys(e).toSorted()); for (const [id, m] of Object.entries(e)) { assert.equal(EMAILS[id].nome, m.nome); igual(EMAILS[id].partes, m.partes, id); igual(EMAILS[id].chaves, m.chaves ?? [], id); }
  assert.deepEqual(Object.keys(AVISOS).toSorted(), Object.keys(a).toSorted()); for (const [id, m] of Object.entries(a)) { const { escolha, ...resto } = AVISOS[id]; igual(resto, m, id); }
});
test("motivos de recusa iguais aos da API", async () => { const { RECUSAS_INICIAIS } = await import(new URL("config/conteudo/recusas.js", API)); igual(RECUSAS, RECUSAS_INICIAIS.map(({ id, grupo, nome, texto }) => ({ id, grupo, nome, texto }))); });
test("motivos da equipe iguais aos da API, com o mesmo mínimo de letras", async () => {
  const { LISTAS_INICIAIS } = await import(new URL("config/conteudo/listas.js", API)), limpo = (l) => l.map((i) => [i.id, i.nome ?? i.name]);
  assert.deepEqual(TEAM_LISTS.map(([id]) => id.split(".")[1]).toSorted(), Object.keys(LISTAS_INICIAIS.motivosDaEquipe).toSorted());
  for (const [id] of TEAM_LISTS) { const v = CONTENT[id].first(); assert.deepEqual(limpo(v), limpo(LISTAS_INICIAIS.motivosDaEquipe[id.split(".")[1]])); assert.equal(CONTENT[id].wrong(v, {}), ""); assert.match(CONTENT[id].wrong([{ ...v[0], name: "Nove letr" }], {}), /pelo menos 10 letras/); }
});
test("a tela recusa os mesmos textos que a API", async () => {
  const api = await import(new URL("utils/conteudo-texto.js", API));
  for (const t of ["Oi", "<b>", "a < b", "javascript:x", "Você fraudou", "documento adulterado", "R$ 10", "CPF", "123456", "Taxa de 10%", "dez por cento", "10,0 % cobrados da empresa", "antecipação de 10%", "adicional de 10%", "110%", "10% por cima e antecipar"]) {
    assert.equal(!!temCodigo(t), !!api.temCodigo(t), t); assert.equal(!!acusa(t), !!api.acusa(t), t); assert.equal(!!temSegredo(t), !!api.temSegredo(t), t); assert.equal(!!taxaEscrita(t, [10]), !!api.taxaEscrita(t, [10]), t);
  }
});
test("cursos, dicas e seguro iguais aos da API", async () => {
  const c = (n) => import(new URL(`config/conteudo/${n}.js`, API)), { APOIO, ASSUNTOS_DA_DICA } = await import("@/lib/config/apoio"), dicas = await c("dicas");
  igual(APOIO.cursos, (await c("cursos")).default.map((t) => ({ minutes: 3, ...t }))); igual(APOIO.dicas, dicas.default); igual(ASSUNTOS_DA_DICA, dicas.SUBJECTS); igual(APOIO.seguro, (await c("seguro")).SEGURO);
  for (const id of ["cursos", "dicas", "seguro"]) assert.equal(CONTENT[id].wrong(CONTENT[id].first({ apoio: APOIO }), { fees: [10] }), "", id);
});
test("o exemplo de aviso no celular sai com o texto verdadeiro, com dados de exemplo no lugar", async () => {
  const { SAMPLES, default: MESSAGES } = await import("@/lib/push/messages"), { compose, say } = await import("@/lib/push/compose");
  for (const [area, tipos] of Object.entries(MESSAGES)) for (const [tipo, m] of Object.entries(tipos)) if (m.aviso) { assert(AVISOS[m.aviso], m.aviso); assert.equal(AVISOS[m.aviso].area, area); assert(AVISOS[m.aviso].canais.includes("celular"), m.aviso); if (m.rule) assert.equal(AVISOS[m.aviso].escolha, m.rule, m.aviso); }
  const n = (a, k) => compose(a, k, { origin: "https://x", test: true }).notification;
  assert.equal(n("autonomo", "presenca").body, "Operador de caixa, amanhã, 14h às 18h. Sem isso, o lugar é liberado. (Teste)"); assert.equal(n("empresa", "chegou").title, "Caio chegou"); assert.equal(say("autonomo", "evento"), null);
  for (const [a, l] of Object.entries(SAMPLES)) for (const k of l) assert(n(a, k).title && !/[{}]|undefined/.test(`${n(a, k).title} ${n(a, k).body}`));
});
