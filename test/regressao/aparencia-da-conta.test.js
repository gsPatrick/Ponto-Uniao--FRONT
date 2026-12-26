/** 26/12/2026: a aparência tinha lugar na API, e o front não mandava nem aplicava. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { lookToApply } = await import("@/hooks/useSharedLook"), { fields } = await import("@/services/live/acoes/comuns");
const AQUI = { tema: "encontro", menu: "aberto", barra: "fixo", texto: "normal", contraste: "normal", movimento: "normal" };

test("aplica só o que a conta tem e o aparelho não mostra", () => {
  assert.deepEqual(lookToApply({ tema: "tarde", menu: "aberto", texto: "maior" }, AQUI), [["tema", "tarde"], ["texto", "maior"]]);
  assert.deepEqual(lookToApply({}, AQUI), [], "conta que nunca escolheu não muda o aparelho");
});
test("valor que a tela não conhece não é aplicado", () => { assert.deepEqual(lookToApply({ tema: "roxo", menu: null, contraste: 3 }, AQUI), []); });
test("as três áreas mandam a aparência para as preferências da conta", () => {
  for (const area of ["autonomo", "empresa", "admin"]) for (const k of Object.keys(AQUI)) assert.ok(fields.some((g) => g.area === area && g.of.includes(k)), `${area}: ${k}`);
});
