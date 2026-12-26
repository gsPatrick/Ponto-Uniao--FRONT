/**
 * 26/12/2026: no iPhone, o check-in não oferecia a câmera, porque o Safari não tem leitor de QR Code (BarcodeDetector).
 * Agora, sem o do navegador, entra o jsQR. Aqui ele lê o mesmo QR Code que a loja mostra.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import jsQR from "jsqr";
import { ligarAparelho } from "../apoio/aparelho.js";

ligarAparelho();
const { QUIET, qrMatrix } = await import("@/lib/qr"), { textIn } = await import("@/lib/leitor-de-qr");

/** A imagem que a câmera veria: o código com `lado` pontos por módulo, girado e com pouco contraste. */
function foto(texto, { lado = 8, giro = 0, claro = 255, escuro = 0 } = {}) {
  const m = qrMatrix(texto), n = m.length + QUIET * 2, size = Math.round(n * lado * 1.5), data = new Uint8ClampedArray(size * size * 4), c = Math.cos(giro), s = Math.sin(giro);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = x - size / 2, dy = y - size / 2, col = Math.floor((dx * c + dy * s) / lado + n / 2) - QUIET, lin = Math.floor((dy * c - dx * s) / lado + n / 2) - QUIET, v = m[lin]?.[col] ? escuro : claro, i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
  }
  return { data, width: size, height: size };
}

test("lê o QR Code da loja: reto, torto, pequeno, com pouca luz e em fundo escuro", () => {
  for (const codigo of ["123456", "000000", "907315"]) for (const jeito of [{}, { giro: 0.3 }, { giro: Math.PI / 2 }, { lado: 4 }, { claro: 120, escuro: 40 }, { claro: 20, escuro: 235 }]) assert.equal(textIn(jsQR, foto(codigo, jeito)), codigo, JSON.stringify({ codigo, ...jeito }));
});

test("sem QR Code na imagem, responde vazio", () => {
  assert.equal(textIn(jsQR, { data: new Uint8ClampedArray(200 * 200 * 4).fill(255), width: 200, height: 200 }), "");
});
