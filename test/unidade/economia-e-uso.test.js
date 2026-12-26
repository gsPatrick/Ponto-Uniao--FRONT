/** "Economizar internet" e "Ajudar a melhorar o aplicativo" só salvavam a escolha, sem efeito nenhum. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { onWifi } from "@/lib/connection";
import { deviceOf, screenOf } from "@/services/usage";

const ler = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
test("só Wi-Fi e cabo contam como rede sem custo; sem a informação, como no iPhone, economiza", () => {
  assert.deepEqual([{ type: "wifi" }, { type: "ethernet" }, { type: "cellular" }, {}, undefined].map(onWifi), [true, true, false, false, false]);
});
test("a tela enviada é só o nome dela, sem nada do que a pessoa buscou", () => {
  assert.deepEqual(["/autonomo", "/autonomo/ganhos?aba=extrato", "/empresa/nova#x"].map(screenOf), ["inicio", "ganhos", "nova"]);
  assert.deepEqual([deviceOf(390, true), deviceOf(820, true), deviceOf(1470, false)], ["celular", "tablet", "computador"]);
});
test("as duas escolhas chegam a quem usa", () => {
  assert.match(ler("components/app/AppShell/AppShell.js"), /countScreen\(area, path, settings\.melhorar\)/);
  for (const p of ["components/worker/WorkerCommunity/Post.js", "components/app/Support/Attachments.js"]) assert.match(ler(p), /useSaver\(\)/, p);
});
