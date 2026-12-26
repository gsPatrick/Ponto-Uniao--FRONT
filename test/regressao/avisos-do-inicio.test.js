/**
 * 26/12/2026: no sino do autônomo, as horas confirmadas vinham da mais antiga para a mais nova, e o Pix e o que era recente caíam na página 2.
 * Causa: a lista seguia a ordem das missões. O que já passou agora vai para o fim, do mais novo para o mais antigo.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar } from "../apoio/relogio.js";

parar();
ligarAparelho();
const { getSnapshot, ME } = await import("@/services/missions"), { notices } = await import("@/lib/worker"), { workerStore } = await import("@/services/settings");

test("horas confirmadas ficam depois do Pix, da mais nova para a mais antiga", () => {
  const d = getSnapshot(), dia = (n) => `2026-11-0${n}`;
  const minha = d.missions.find((m) => m.people.some((p) => p.id === ME)), eu = minha.people.find((p) => p.id === ME);
  const feita = { ...minha, canceled: undefined, people: [{ ...eu, status: "finalizada", hoursOk: true, value: 80, issue: undefined }] };
  const missions = [1, 2, 3].map((n) => ({ ...feita, id: `feita-${n}`, date: dia(n) }));
  const ids = notices({ ...d, missions, events: [] }, { ...workerStore.get() }, []).map((x) => x.id), horas = ids.filter((i) => i.startsWith("horas-"));
  assert.deepEqual(horas.map((i) => i.match(/feita-\d/)[0]), ["feita-3", "feita-2", "feita-1"]);
  assert.ok(ids.findIndex((i) => i.startsWith("pago-")) < ids.indexOf(horas[0]), ids.join());
});
