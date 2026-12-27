/** 27/12/2026: ligada à API, a suspensão de 24 horas dizia "você fica 35 horas sem reservar" e desenhava um dia a mais: sem a duração, a tela contava desde a meia-noite. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { shape } from "@/services/live/vazio";

const pausa = (hours) => shape("autonomo", { pause: { mission: null, on: "2026-12-27", until: "2026-12-28", endsAt: "2026-12-28T14:12:50.353Z", kind: "sem-confirmar", hours } }).pause;
test("a duração que a API manda chega à tela; sem número, a tela faz a conta de antes", () => { assert.equal(pausa(24).hours, 24); assert.equal(pausa(null).hours, undefined); });
test("a tela usa a duração da API antes de contar pelos dias", () => assert.match(readFileSync("components/worker/WorkerPause/WorkerPause.js", "utf8"), /const hours = pause\.hours \?\?/));
