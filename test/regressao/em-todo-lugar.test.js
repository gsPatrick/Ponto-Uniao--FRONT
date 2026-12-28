/** 28/12/2026: o guia termina, nas três áreas, com a animação dos aparelhos e o botão de baixar do aparelho em uso. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { downloadName } from "@/lib/thisDevice";

const ler = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
test("o botão diz o nome do aparelho em uso, e só promete instalar quando o navegador deixa", () => {
  const de = (device, ua, ready = false) => downloadName(device, ready, ua);
  assert.deepEqual([de("ios", "iPhone"), de("ios", "Macintosh"), de("ios", "iPad"), de("android", "Android 14; Mobile"), de("android", "Android 14; SM-X200"), de("computador", "Macintosh"), de("computador", "Windows", true), de("dentro", "iPhone Instagram"), de(null, "")],
    ["Baixar no iPhone", "Baixar no iPad", "Baixar no iPad", "Baixar no celular", "Baixar no tablet", "Baixar o aplicativo", "Instalar neste computador", "Baixar o aplicativo", "Baixar o aplicativo"]);
});
test("a animação vem depois da última parada, em todas as áreas, e a janela do fim continua lá", () => {
  const tour = ler("components/app/Guide/Tour.js"); assert.match(tour, /at === stops\.length\) return <Everywhere area=\{area\}/); assert.match(tour, /at > stops\.length\) return <Cover key="fim"/);
});
test("quem escolheu menos movimento vê o fim parado, e quem já está no aplicativo não recebe o botão de baixar", () => {
  const tela = ler("components/app/Everywhere/Everywhere.js"); assert.match(tela, /useState\(calm \? END : 0\)/); assert.match(tela, /inside \? <Button full onClick=\{onDone\}>Continuar/);
});
