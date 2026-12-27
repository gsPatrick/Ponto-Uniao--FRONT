/** 26/12/2026: remover a unidade fazia quem cuidava só dela ver todas as outras, sem aviso. */
import "../apoio/atalho.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

const { unitStop } = await import("@/services/company");
const nada = { missions: [], company: { wallet: {} } }, com = (gestores) => unitStop("v", nada, { unidades: [{ id: "c" }, { id: "v" }], gestores });
test("unidade com gestor que cuida só dela não sai, nem com convite pendente", () => {
  assert.equal(com([{ nome: "Sônia", unidade: "" }]), null);
  assert.match(com([{ nome: "Gil Moura", unidade: "v" }])[1], /^Gil Moura cuida só desta unidade/);
  assert.match(com([{ nome: "Gil", unidade: "v" }, { nome: "Bruna", unidade: "v", convite: true }])[1], /^2 gestores cuidam/);
});
