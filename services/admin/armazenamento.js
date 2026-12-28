/** Onde os arquivos ficam e quanto ocupam. Rotas: GET /armazenamento e POST /armazenamento/teste. DEMONSTRAÇÃO: os números saem do volume escolhido em Simular. */
import { live, record } from "@/services/admin/store";
import { link, linkRead } from "@/services/live/ligar";

/** O que o plano grátis da Cloudflare guarda. É dela, e não uma regra nossa. */
export const FREE_GB = 10;
const DEMO = { novo: [0, 0, 0, 0], poucos: [14, 9.4e6, 0, 0], comum: [1240, 1.31e9, 3, 18], muitos: [184000, 12.6e9, 420, 2300] };
const KINDS = [["documentos", 0.52, 0.55], ["anexos", 0.14, 0.17], ["comunidade", 0.1, 0.11], ["contratos", 0.06, 0.08], ["comprovantes", 0.08, 0.05], ["fotos", 0.08, 0.03], ["seguro", 0.02, 0.01]], GROWTH = [0.08, 0.1, 0.14, 0.17, 0.22, 0.19];
const lastMonths = () => { const d = new Date(); return GROWTH.map((_, i) => { const m = new Date(d.getFullYear(), d.getMonth() - (GROWTH.length - 1 - i), 1); return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`; }); };
const demo = ([quantos, bytes, guardados, trocados]) => ({ onde: "cloudflare", quantos, bytes, guardados, trocados, apagando: 0, maior: quantos ? Math.min(9.8e6, bytes / 3) : 0,
  tipos: quantos ? KINDS.map(([id, n, b]) => ({ id, quantos: Math.max(1, Math.round(quantos * n)), bytes: Math.round(bytes * b) })) : [], meses: lastMonths().map((mes, i) => ({ mes, quantos: Math.round(quantos * GROWTH[i]), bytes: Math.round(bytes * GROWTH[i]) })) });
/** { onde: "cloudflare" | "servidor", quantos, bytes, maior, guardados, trocados, apagando, tipos: [{ id, quantos, bytes }], meses: [{ mes: "2026-12", quantos, bytes }] }, ou nulo enquanto não chega. */
export const storageNow = linkRead("storageNow", live((s) => demo(DEMO[s.volume] ?? DEMO.comum)), () => null);
/** { ok, texto } */
export const testStorage = link("testStorage", () => {
  record("armazenamento", "armazenamento.testar", [{ id: "arquivos", nome: "Arquivos" }]);
  return { ok: true, texto: "Guardou, abriu e apagou um arquivo de teste." };
});
