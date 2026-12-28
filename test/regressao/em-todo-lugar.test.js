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
  const tela = ler("components/app/Everywhere/Everywhere.js"); assert.match(tela, /useState\(calm \? END : OPEN\)/); assert.match(tela, /inside \? <Button full onClick=\{onDone\}>Continuar/);
});
test("a logo aparece inteira e a cor do fundo sai do ponto dela, sem bola solta atrás dos aparelhos", () => {
  const tela = ler("components/app/Everywhere/Everywhere.js"), css = ler("components/app/Everywhere/Everywhere.module.css");
  assert.match(tela, /className=\{styles\.logo\}[^>]*><span className=\{styles\.mark\}><BrandMark/); assert.match(tela, /b\.height \* \(18 \/ 64\)/);
  assert.doesNotMatch(css, /\.ended \.sky/);
});
test("o navegador aparece nos três aparelhos, cada um com a barra dele", () => {
  const tela = ler("components/app/Everywhere/Everywhere.js"); assert.match(tela, /KINDS\.map\(\(kind, k\) => <Device/); assert.match(tela, /at === WEB \? styles\.web/);
});
test("as trocas são fluidas: nada muda de tamanho nem de lugar por layout, só transform, opacidade e cor", () => {
  const css = ler("components/app/Everywhere/Everywhere.module.css");
  for (const [, t] of css.matchAll(/transition: ([^;]+);/g)) assert.doesNotMatch(t, /\b(width|height|left|top|margin|padding|border-radius|clip-path)\b/, t);
});
test("toda cor do fundo nasce do ponto e cresce, nenhuma recolhe; o ponto já tem a próxima cor", () => {
  const css = ler("components/app/Everywhere/Everywhere.module.css");
  assert.match(ler("components/app/Everywhere/Everywhere.js"), /\[1, 2, 3, 4\]\.map\(\(n\) => <i key=\{n\} className=\{at >= n \? styles\.full/);
  assert.match(css, /\.sky i \{[^}]*transform: scale\(0\)/); assert.doesNotMatch(css, /data-cena[^{\n]*\.sky/);
  assert.match(css, /\[data-cena="1"\] \.logo \{ --mark-dot: var\(--surface-2\); \}/); assert.match(css, /\[data-cena="3"\] \.logo \{ --mark-dot: var\(--painel\); \}/);
});
test("antes do celular, a abertura diz do que se trata; quem pediu menos movimento vai direto ao fim", () => {
  const tela = ler("components/app/Everywhere/Everywhere.js"); assert.match(tela, /OPEN = -1/); assert.match(tela, /!calm && <div key=\{`abertura/);
  const [primeiro] = tela.match(/TIMES = \[(\d+)/).slice(1).map(Number); assert.ok(primeiro >= 5500, "tempo para ler a frase");
});
test("a janela abre antes da medida, para a logo já nascer no meio", () => {
  const tela = ler("components/app/Everywhere/Everywhere.js"), abre = tela.indexOf("useLayoutEffect(() => { const el = ref.current; if (!el.open) el.showModal()");
  assert.ok(abre > 0 && abre < tela.indexOf("const measure"));
});
test("quem pula o guia, no convite ou no meio, também vê a animação, e depois dela vai ao Início", () => {
  const tour = ler("components/app/Guide/Tour.js");
  assert.match(tour, /const skip = \(\) => \{ setSkipped\(true\); onAt\(stops\.length\); \}/);
  assert.match(tour, /other="Agora não" onAction=\{\(\) => onAt\(0\)\} onLeave=\{skip\}/); assert.match(tour, /<Walk [^>]*onLeave=\{skip\}/s);
  assert.match(tour, /onDone=\{\(\) => \(skipped \? leave\(\) : onAt\(at \+ 1\)\)\}/);
});
