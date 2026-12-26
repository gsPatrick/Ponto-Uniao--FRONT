/** A equipe desfaz uma falta fora do prazo da loja: a suspensão some, e a pessoa lê o motivo. Quem chama é a API; aqui, a função das áreas. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar, semDemora } from "../apoio/relogio.js";

parar(); ligarAparelho();
const { ME, editData, getSnapshot, markAbsent, pauseOf, teamUndoAbsent } = await import("@/services/missions");
const { today } = await import("@/lib/missions");

test("falta fora do prazo da loja: a equipe desfaz, a suspensão some e a pessoa lê o motivo", async () => {
  const id = "f"; editData(() => ({ missions: [{ id, role: "reposicao", company: "modelo", place: "Mercado Modelo", unit: "Centro", km: 1, date: today(), start: 8, hours: 4, seats: 1, rate: 20, code: "1", people: [{ id: ME, name: "Eu", status: "confirmada", hoursOk: false, rating: 0 }] }], pause: null, events: [] }));
  await semDemora(Promise.resolve(markAbsent(id, ME))); assert(pauseOf(getSnapshot()));
  teamUndoAbsent(id, ME, "A loja marcou a pessoa errada"); assert.equal(pauseOf(getSnapshot()), null); assert.equal(getSnapshot().missions[0].people[0].status, "confirmada"); assert(JSON.stringify(getSnapshot().events).includes("marcou a pessoa errada"));
});
