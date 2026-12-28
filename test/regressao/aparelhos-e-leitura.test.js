/** 28/12/2026: cada aparelho conectado leva a marca do sistema, e as escolhas de leitura valem na tela, na conta e antes da primeira pintura. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const { deviceOf } = await import("@/lib/device");
const ler = (p) => readFileSync(p, "utf8");
test("a marca e o tipo de cada nome que a API guarda, e o que ela não reconheceu", () => {
  const de = (aparelho, sistema) => { const d = deviceOf({ aparelho, sistema }); return `${d.brand}/${d.kind}`; };
  assert.deepEqual([de("iPhone", "iOS"), de("iPad", "iOS"), de("Mac", "macOS"), de("Celular Android", "Android"), de("Tablet Android", "Android"), de("Computador Windows", "Windows"), de("Computador Linux", "Linux"), de("Aparelho", ""), de(null, undefined)],
    ["apple/mobile", "apple/tablet", "apple/computer", "android/mobile", "android/tablet", "windows/computer", "linux/computer", "/computer", "/computer"]);
});
test("cada escolha de leitura existe em todos os lugares que a guardam", () => {
  for (const k of ["negrito", "leitura", "foco", "semana"]) for (const f of ["hooks/usePrefs.js", "hooks/useSharedLook.js", "lib/boot.js", "services/settings.js", "services/live/acoes/comuns.js", "components/app/Settings/topics.js"]) assert.match(ler(f), new RegExp(`\\b${k}\\b`), `${k} em ${f}`);
  for (const k of ["negrito", "leitura", "foco"]) assert.match(ler("app/globals.css"), new RegExp(`data-${k}=`));
});
test("o espaço dos arquivos é do sistema, e não da conta de quem administra", () => {
  assert.match(ler("components/admin/AdminSystem/topics.js"), /row\("espaco"/); assert.doesNotMatch(ler("components/admin/AdminSettings/topics.js"), /id: "espaco"/);
});
