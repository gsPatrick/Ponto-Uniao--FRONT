/**
 * Quantas vezes cada tela abriu, só de quem ligou "Ajudar a melhorar o aplicativo". Rota: GET /uso?dias=&area=. Quem abriu nunca é gravado.
 * DEMONSTRAÇÃO: os números saem do volume escolhido em Simular.
 */
import { adminNow } from "@/services/admin/store";
import { linkRead } from "@/services/live/ligar";

const DEMO = { autonomo: [["inicio", 420], ["missoes", 365], ["ganhos", 210], ["perfil", 96], ["comunidade", 74], ["regras", 31], ["documentos", 22], ["configuracoes", 18], ["camiseta", 9], ["pausa", 3]], empresa: [["inicio", 190], ["missoes", 164], ["nova", 88], ["faturas", 41], ["conta", 27], ["regras", 12], ["documentos", 8], ["configuracoes", 6]] };
const TIMES = { novo: 0, poucos: 0.03, comum: 1, muitos: 1870 }, sum = (l) => l.reduce((t, x) => t + x.vezes, 0);
function usageDemo(dias, area = "") {
  const by = TIMES[adminNow().volume] * (dias / 30), telas = Object.entries(DEMO).filter(([a]) => !area || a === area).flatMap(([a, l]) => l.map(([tela, n]) => ({ area: a, tela, vezes: Math.round(n * by) }))).filter((x) => x.vezes).sort((a, b) => b.vezes - a.vezes);
  const total = sum(telas), tablet = Math.round(total * 0.05), pc = Math.round(total * (area === "empresa" ? 0.6 : 0.2));
  return { total, telas, aparelhos: [["celular", total - tablet - pc], ["computador", pc], ["tablet", tablet]].map(([aparelho, vezes]) => ({ aparelho, vezes })).filter((x) => x.vezes).sort((a, b) => b.vezes - a.vezes), instalado: Math.round(total * 0.62) };
}
/** (dias, area?) → { total, telas: [{ area, tela, vezes }], aparelhos: [{ aparelho, vezes }], instalado }, ou nulo enquanto não chega. */
export const usageNow = linkRead("usageNow", usageDemo, () => null);
