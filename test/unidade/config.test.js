/** Contatos e dados da empresa que a equipe troca: o que entra quebrado sai vazio, e vazio não vira link. */
import assert from "node:assert/strict";
import { globSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import arrumar, { email, telefone, whatsapp } from "@/lib/config/arrumar";
import INICIAL from "@/lib/config/inicial";
import { contactsOf, whatsLink } from "@/lib/contact";
import EMERGENCY from "@/lib/emergency";

const RAIZ = fileURLToPath(new URL("../../", import.meta.url));
const ids = (contatos) => contactsOf(arrumar({ contatos }).contatos).map((c) => c.id);

test("o inicial já está arrumado, e nada chega null", () => {
  assert.deepEqual(arrumar(INICIAL), INICIAL);
  assert.deepEqual(arrumar(null), INICIAL);
  assert.deepEqual(arrumar({ contatos: { telefone: null, horario: null, redes: null }, privacidade: null }), INICIAL);
});
test("WhatsApp sempre com 55, com ou sem máscara", () => {
  for (const v of ["(11) 98888-7777", "11988887777", "5511988887777", "+55 11 98888-7777"]) assert.equal(whatsapp(v), "5511988887777", v);
  assert.equal(whatsapp("55 98888-7777"), "5555988887777"); // o DDD 55 existe: não é o código do país
  for (const v of ["", "(00) 00000-0000", "988887777", "551198888777766", null, 5]) assert.equal(whatsapp(v), "", String(v));
});
test("telefone, 0800 e e-mail: o que não funciona vira vazio", () => {
  assert.equal(telefone("(11) 3000-0000"), "1130000000"); assert.equal(telefone("0800 123 4567"), "08001234567"); assert.equal(telefone("190"), "");
  assert.equal(email(" Ajuda@Ponto.com.br "), "ajuda@ponto.com.br");
  for (const v of ["ajuda@exemplo.com", "a@mail.example.com", "a@b.com?bcc=x@y.com", "a@b.com\nBcc: x@y.com", "sem-arroba"]) assert.equal(email(v), "", v);
});
test("rede social: só https e no domínio dela", () => {
  const redes = (url) => arrumar({ contatos: { redes: [{ rede: "instagram", url }] } }).contatos.redes.length;
  assert.equal(redes("https://www.instagram.com/ponto"), 1);
  for (const v of ["http://instagram.com/x", "https://instagram.com.golpe.com/x", "https://eu@instagram.com/x", "javascript:alert(1)", ""]) assert.equal(redes(v), 0, v);
});
test("só aparece o caminho que existe", () => {
  assert.deepEqual(ids({}), []); assert.equal(whatsLink("", INICIAL.contatos), "");
  assert.deepEqual(ids({ telefone: "1130000000" }), ["telefone"]);
  assert.deepEqual(ids({ whatsapp: "11988887777", telefone: "1130000000", email: "ajuda@ponto.com.br", redes: [{ rede: "x", url: "https://x.com/ponto" }] }), ["whats", "telefone", "email", "rede-0"]);
  const [zap] = contactsOf(arrumar({ contatos: { whatsapp: "11988887777" } }).contatos);
  assert.equal(zap.href, `https://wa.me/5511988887777?text=${encodeURIComponent("Oi! Preciso de ajuda com o Ponto União.")}`);
});
test("a emergência nunca fica sem telefone", () => {
  assert.deepEqual(EMERGENCY.map((e) => e.number), ["192", "193", "190"]);
  assert.deepEqual(arrumar({ suporte: { emergencia: [] } }).suporte.emergencia, INICIAL.suporte.emergencia);
});
test("o servidor, na demonstração, monta a página com o inicial", async () => {
  assert.deepEqual(await (await import("@/lib/config/servidor")).default(), INICIAL);
});
test("nenhuma tela traz número de exemplo", () => {
  const ruins = globSync("{app,components,lib,services}/**/*.js", { cwd: RAIZ }).filter((f) => statSync(RAIZ + f).isFile()).filter((f) => /\(00\) ?0|número de exemplo/i.test(readFileSync(RAIZ + f, "utf8")));
  assert.deepEqual(ruins, []);
});
/** Contato escrito no código não muda no painel. "a definir" entre [[ ]] é aviso para o advogado, e fica. A lista só pode diminuir. */
test("nenhum contato fixo no código, nem 'a definir' novo", () => {
  const fixo = /wa\.me\/\d|["'`](tel|mailto):[^"'`$]/, falta = /(?<!\[\[)a definir/i;
  const ruins = globSync("{app,components,lib,services}/**/*.js", { cwd: RAIZ }).filter((f) => statSync(RAIZ + f).isFile()).filter((f) => { const t = readFileSync(RAIZ + f, "utf8"); return fixo.test(t) || falta.test(t); });
  // O valor inicial do seguro é o da API, palavra por palavra. Ninguém lê: os dados só aparecem com o seguro valendo, e Sistema não deixa ligar sem trocar.
  assert.deepEqual(ruins, ["lib/config/apoio.js"]);
});
test("trocar razão social ou CNPJ sobe a versão dos termos e diz o que mudou; trocar contato não", async () => {
  const guardado = new Map(); globalThis.localStorage ??= { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v), removeItem: (k) => guardado.delete(k) };
  const { publishConfig, resetConfig } = await import("@/services/config"), legal = await import("@/lib/legal/meta");
  const antes = legal.LEGAL_VERSION, data = legal.LEGAL_DATE;
  publishConfig({ contatos: { telefone: "1130000000" } }); assert.equal(legal.LEGAL_VERSION, antes);
  publishConfig({ empresa: { razao: "Ponto Ltda.", cnpj: "12345678000190" } });
  assert.equal(legal.LEGAL_VERSION, `${antes}-3`); assert.notEqual(legal.LEGAL_DATE, "Invalid Date");
  assert.deepEqual(legal.legalSince("autonomo", antes), [["Quem responde pelo Ponto União", "Agora está escrito: Ponto Ltda., CNPJ 12.345.678/0001-90."]]);
  resetConfig(); assert.equal(legal.LEGAL_VERSION, antes); assert.equal(legal.LEGAL_DATE, data);
});
