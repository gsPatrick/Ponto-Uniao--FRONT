/**
 * Os três volumes de uma conta: zero (acabou de chegar, sem nada), comum (os dados de exemplo) e extremo (o máximo que os campos aceitam, e listas longas).
 *   await comVolume(page, "autonomo", "extremo"); await abrirTela(page, "/autonomo/ganhos");
 */
import { abrir, comDados, expect, guardar, simular } from "./tela.js";

export const VOLUMES = ["zero", "comum", "extremo"];
/** O que nenhuma tela pode mostrar, com muito ou com nada. */
export const QUEBRADO = /undefined|NaN|null|\[object|Invalid Date|Infinity|\{\w+\}|R\$ ?-?$|(?<![\d.,])1 (dias|horas|missões|pessoas|lugares|unidades|avisos|itens|notas|vezes)\b/m;
const PALAVRAS = "Procure a pessoa responsável na entrada de serviço e avise que chegou para a missão. ";
/** Texto com exatamente n letras: o limite do campo. */
export const texto = (n) => PALAVRAS.repeat(Math.ceil(n / PALAVRAS.length)).slice(0, n).trim();
const AJUSTES = {
  autonomo: { apelido: "", telefone: "", email: "nova@exemplo.com", endereco: "", pix: "", pixTipo: "" },
  empresa: { sobre: "", unidades: [], gestores: [{ id: "g1", nome: "Sônia Prates", email: "sonia@exemplo.com", papel: "dono", unidade: "" }], telefone: "", emailFatura: "", limite: "0" },
};
/** Roda no navegador. */
function esvaziar(d) {
  d.worker = { ...d.worker, rating: 0, done: 0, trainings: [] };
  Object.assign(d.company, { units: [], favorites: [], blocked: [], wallet: {}, moves: [], invoices: [], recargas: [] });
  Object.assign(d, { missions: [], events: [], holds: [], paid: [], pause: null }); d.next.items = [];
}
/** Deixa a conta no volume pedido. Depois, é só abrir as telas. O extremo é o "Muitos dados" de Simular (services/many.js). */
export async function comVolume(page, area, volume) {
  if (volume === "extremo") {
    await simular(page, area, /^Muitos dados/);
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("ponto.demo")).missions.length)).toBe(900);
  }
  if (volume !== "zero") return;
  await guardar(page, { local: { [area === "empresa" ? "ajustes.empresa" : "ajustes"]: AJUSTES[area] } });
  await abrir(page, `/${area}`);
  await comDados(page, esvaziar);
}
