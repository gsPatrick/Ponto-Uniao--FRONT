/** A Comunidade começa igual nos dois lados, e um texto que a tela aceita a API também aceita. */
import assert from "node:assert/strict";
import { test } from "node:test";
import arrumar from "@/lib/config/arrumar";
import COMUNIDADE from "@/lib/config/comunidade";
import { wrongText } from "@/lib/community";

const API = new URL("../../../Ponto-Uniao--API/src/", import.meta.url);
test("os valores iniciais são os da API, sem dizer quantas denúncias escondem", async () => {
  const a = await import(new URL("config/conteudo/comunidade.js", API)); assert.deepEqual(COMUNIDADE, a.comunidadeNaTela(a.COMUNIDADE));
});
test("o texto da pessoa é aceito ou recusado igual nos dois lados", async () => {
  const { textoDaPessoa } = await import(new URL("features/comunidade/texto-da-pessoa.js", API)), api = (t) => { try { textoDaPessoa(t, { campo: "texto", max: 50, min: 1 }); return ""; } catch (e) { return e.message; } };
  for (const t of ["Bom dia", "", "   ", "a".repeat(50), "a".repeat(51), "(11) 98765-4321", "11 98765 4321", "11987654321", "98765-4321", "ana@mail.com", "529.982.247-25", "www.site.com", "golpe.com.br", "http://x", "<b>oi</b>", "Fiz 10 missões em 2026.", "Das 14h às 18h, R$ 80,00", "Das 08:00 às 12:00. Valeu", "2 < 3 e 5 > 4"]) assert.equal(wrongText(t, 50), api(t), t);
});
test("configuração quebrada volta ao inicial, e a lista antiga de reações é ignorada", () => {
  assert.deepEqual(arrumar({ comunidade: { assuntos: [], motivos: "x", suspensa: "tudo", limites: { publicacao: -1 } } }).comunidade, COMUNIDADE); assert.deepEqual(arrumar({ comunidade: { reacoes: [["gostei", "Gostei"]] } }).comunidade, COMUNIDADE);
});
