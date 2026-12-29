import assert from "node:assert/strict";
import { test } from "node:test";
import { noMissions } from "../../lib/worker.js";
test("sem missão lotada, nunca diz que todas foram reservadas", () => {
  assert.equal(noMissions(0).title, "Nenhuma missão aberta agora."); assert.equal(noMissions(0, true).title, "Nenhuma missão neste dia.");
  assert.equal(noMissions(3).title, "Todas as missões já foram reservadas."); assert.equal(noMissions(1, true).title, "Todas as missões deste dia já foram reservadas.");
});
