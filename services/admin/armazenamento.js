/** Onde os arquivos ficam e quanto ocupam. Rotas: GET /armazenamento e POST /armazenamento/teste. DEMONSTRAÇÃO: os números saem do volume escolhido em Simular. */
import { live, record } from "@/services/admin/store";
import { link, linkRead } from "@/services/live/ligar";

/** O que o plano grátis da Cloudflare guarda. É dela, e não uma regra nossa. */
export const FREE_GB = 10;
const DEMO = { novo: [0, 0, 0], poucos: [14, 9.4e6, 0], comum: [1240, 1.31e9, 3], muitos: [184000, 12.6e9, 420] };
/** { onde: "cloudflare" | "servidor", quantos, bytes, guardados }, ou nulo enquanto não chega. */
export const storageNow = linkRead("storageNow", live((s) => { const [quantos, bytes, guardados] = DEMO[s.volume] ?? DEMO.comum; return { onde: "cloudflare", quantos, bytes, guardados }; }), () => null);
/** { ok, texto } */
export const testStorage = link("testStorage", () => {
  record("armazenamento", "armazenamento.testar", [{ id: "arquivos", nome: "Arquivos" }]);
  return { ok: true, texto: "Guardou, abriu e apagou um arquivo de teste." };
});
