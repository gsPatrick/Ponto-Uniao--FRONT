/**
 * O Chrome às vezes abre e não responde: o primeiro teste gastava os 90 segundos dele e caía em "browser.newContext: Test ended"
 * (25/12/2026, duas vezes, com a máquina ocupada; a causa não foi reproduzida). Aqui o navegador prova que responde antes de
 * qualquer teste. Se não responder, só ele é trocado, uma vez, e a troca aparece no resumo. O teste nunca é repetido.
 */
import { appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const LIMITE = 20_000, ANOTADO = "navegador-travou.txt";
const responde = async (b, limite) => {
  let relogio;
  const cansou = new Promise((_, nao) => { relogio = setTimeout(() => nao(new Error(`o Chrome abriu e não respondeu em ${limite / 1000} s`)), limite); });
  try { await Promise.race([b.newContext().then((c) => c.close()), cansou]); } finally { clearTimeout(relogio); }
};
export async function navegadorPronto(primeiro, abrir, { limite = LIMITE, pasta = tmpdir() } = {}) {
  try { await responde(primeiro, limite); return primeiro; } catch (e) {
    appendFileSync(join(pasta, ANOTADO), `${new Date().toISOString()} ${e.message}\n`);
    primeiro.close().catch(() => {}); // não espera: ele não está respondendo
    const outro = await abrir();
    await responde(outro, limite); // o segundo que travar derruba a rodada
    return outro;
  }
}
