/**
 * 26/12/2026: no sino, "Sua fatura fechou. Toque para ver e pagar." não abria nada; na área do autônomo, "Seu Pix foi enviado. Toque para ver…" também não.
 * Causa: a API sabia a tela de cada aviso e não a mandava, e a lista do sino só guardava o endereço de missão.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ligarAparelho } from "../apoio/aparelho.js";
import { parar } from "../apoio/relogio.js";

parar();
ligarAparelho();
const { getSnapshot } = await import("@/services/missions"), { notices } = await import("@/lib/worker"), { companyNotices } = await import("@/lib/company"), { workerStore, companyStore } = await import("@/services/settings");
const aviso = (to, href) => ({ id: `e1-${to}`, to, title: "Aviso", text: "Toque para ver.", at: "2026-11-01T09:00", must: true, href });

test("o aviso leva à tela que a API mandou, nas duas áreas", () => {
  const d = getSnapshot();
  d.events.unshift(aviso("empresa", "/empresa/faturas?aba=fatura"), aviso("voce", "/autonomo/ganhos"));
  const achar = (lista, id) => lista.find((x) => x.id === id)?.href;
  assert.equal(achar(notices(d, { ...workerStore.get() }, []), "e1-voce"), "/autonomo/ganhos");
  assert.equal(achar(companyNotices(d.missions, companyStore.get(), null, d.day), "e1-empresa"), "/empresa/faturas?aba=fatura");
});
