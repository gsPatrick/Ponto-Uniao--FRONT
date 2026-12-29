/** 28/12/2026: no primeiro acesso dava para salvar com campo vazio, a chave Pix não tinha tipo e "Agora não" pulava o que é preciso para abrir. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { bareKey, KEY_TYPE, payLacks, payProblem, sayPayTo, typeOfKey } from "@/lib/admin/payTo";
import { rulesError } from "@/lib/rulesError";
import { rulesNow } from "@/services/rules";

const ler = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const CERTAS = { cnpj: "11.222.333/0001-81", cpf: "111.444.777-35", celular: "(51) 99999-0000", email: "a@exemplo.com", aleatoria: "123e4567-e89b-42d3-a456-426614174000" };
test("cada tipo de chave aceita só a chave dele", () => {
  assert.deepEqual(Object.keys(KEY_TYPE).toSorted(), Object.keys(CERTAS).toSorted());
  for (const [tipo, chave] of Object.entries(CERTAS)) {
    assert.equal(payProblem({ tipo, chave }), ""); assert.equal(typeOfKey(chave), tipo);
    for (const outro of Object.keys(CERTAS)) if (outro !== tipo) assert.ok(payProblem({ tipo: outro, chave }), `${outro} aceitou ${tipo}`);
  }
  assert.equal(bareKey({ tipo: "cnpj", chave: CERTAS.cnpj }), "11222333000181"); assert.equal(bareKey({ chave: CERTAS.celular }), "51999990000"); assert.equal(typeOfKey(""), ""); assert.equal(typeOfKey("abc"), "");
});
test("o que falta aparece campo a campo, e completo não falta nada", () => {
  assert.deepEqual(Object.keys(payLacks({ chave: "", titular: "", banco: "" })), ["tipo", "titular", "banco"]);
  assert.deepEqual(Object.keys(payLacks({ tipo: "cpf", chave: "", titular: "Ana", banco: " " })), ["chave", "banco"]);
  assert.deepEqual(payLacks({ tipo: "cpf", chave: CERTAS.cpf, titular: "Ana", banco: "Inter" }), {});
  assert.deepEqual(payLacks({ chave: CERTAS.email, titular: "Ana", banco: "Inter" }), {}, "chave de antes do tipo");
});
test("chave que não combina com o tipo não salva em Sistema, e o histórico diz o tipo sem abrir a chave", () => {
  const { values } = rulesNow();
  assert.equal(rulesError({ ...values, PAY_TO: { ...values.PAY_TO, tipo: "cpf", chave: "123" } }, values)?.rule, "PAY_TO"); assert.equal(rulesError({ ...values, PAY_TO: { ...values.PAY_TO, tipo: "cpf", chave: CERTAS.cpf } }, values)?.rule, undefined);
  const [tipo, chave] = sayPayTo({}, { tipo: "cnpj", chave: CERTAS.cnpj }); assert.equal(tipo.to, "CNPJ"); assert.ok(!chave.to.includes("222"));
});
test("nenhuma pergunta obrigatória tem \"Agora não\"; só os avisos e o Pix da camiseta", () => {
  assert.doesNotMatch(ler("components/admin/AdminStart/StartSetup.js"), /Agora não/);
  const setup = ler("components/app/Guide/Setup.js"); assert.equal(setup.match(/<Frame [^\n]*onNext=/g).length, 2, "avisos e, desde 29/12/2026, a camiseta com valor: ninguém é obrigado a pagar para abrir o aplicativo"); assert.match(setup, /onNext=\{total && !own \? onNext : undefined\}/); assert.match(setup, /function Alerts[^]*onNext=\{\(\) => \{ push\.later/);
  assert.match(setup, /\{\.\.\.locked\}/); assert.match(ler("components/admin/AdminStart/StartSetup.js"), /: locked\)\}/);
  assert.match(ler("components/app/Guide/locked.js"), /onClose: [^\n]*showModal/, "dois Esc seguidos fechavam a janela");
});
test("não dá para seguir com todas as funções desligadas, e cada unidade responde como a equipe entra", () => {
  assert.match(ler("components/admin/AdminStart/StartSetup.js"), /ligada: roles\.every\(\(r\) => r\.inactive\)/);
  assert.match(ler("components/app/Guide/Setup.js"), /unidades\.some\(\(u\) => u\.id !== unit\.id/);
});
test("recusado pela API, a tela vai até o aviso, que ficava atrás dos botões", () => {
  assert.match(ler("components/admin/AdminStart/StartSetup.js"), /return focusWrong\(ref\.current\); \/\/ recusado/); assert.match(ler("components/app/Guide/Setup.js"), /else see\(\);/);
});
test("as perguntas são respondidas na hora: nenhuma tem saída", () => {
  for (const f of ["components/admin/AdminStart/StartSetup.js", "components/app/Guide/Setup.js"]) assert.doesNotMatch(ler(f), /SignOut|continuar depois|closeSession/);
});

test("a lista de valores mostra o desenho de cada função", () => {
  assert.match(ler("components/admin/AdminStart/StartSetup.js"), /<RoleArt role=\{r\.id\} \/><\/span><strong>\{r\.name\}/);
});
