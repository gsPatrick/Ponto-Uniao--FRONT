// O erro: uma regra ou um texto que o aplicativo ainda não conhece derrubava Sistema, Histórico ("Algo saiu do lugar").
import assert from "node:assert/strict";
import { test } from "node:test";
import { timeline } from "@/lib/admin/changes";

test("histórico: o que não se conhece fica de fora, e o resto continua", () => {
  const v = (versao, mudou) => ({ versao, em: "2026-12-26T12:00:00Z", por: "Sônia", motivo: "Ajuste", mudou });
  const list = timeline([v(1, [{ regra: "NOVIDADE", antes: 1, depois: 2 }]), v(2, [{ regra: "TOLERANCE", antes: 0.25, depois: 0.5 }, { regra: "NOVIDADE", antes: 1, depois: 2 }]), v(3, undefined)], [v(4, [{ conteudo: "novidade", itens: [], antes: null }])], { TOLERANCE: 0.5 }, () => null);
  assert.deepEqual(list.map((x) => [x.id, x.items.length]), [["r2", 1]]); assert.deepEqual(list[0].rules, { TOLERANCE: 0.25 });
});
