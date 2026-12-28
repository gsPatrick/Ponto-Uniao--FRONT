/** O que é igual nas áreas: opções da pessoa, avisos lidos, aceite dos termos, nota do aplicativo, segurança, cópia dos dados e fim da conta. Frente 1. Formato em ./index.js. */
import download from "@/lib/download";

export default {
  endSession: { send: (store, id) => ["DELETE", `/conta/sessoes/${id}`] },
  endOthers: { send: () => ["DELETE", "/conta/sessoes"] },
  setTwoSteps: { send: (store, on, senha) => [on ? "POST" : "DELETE", "/conta/duas-etapas", { senha }], back: () => undefined },
  // A conta acabou junto com a sessão: ler de novo daria "sua sessão venceu".
  deleteAccount: { refresh: false, parts: (r) => r?.situacao === "inativada", send: (area, store, { senha, confirmacao }) => ["POST", "/conta/excluir", { senha, confirmacao }], back: (r) => (r?.situacao === "inativada" ? r : null) },
  copyData: { refresh: false, run: async (call) => { const all = await call("GET", "/lgpd/copia"); if (!all || typeof all !== "object") throw Object.assign(new Error("A cópia não veio. Tente de novo."), { code: "resposta-invalida" }); download("ponto-uniao-meus-dados.json", JSON.stringify(all, null, 2), "application/json"); } },
};

/** As de PATCH /conta/preferencias, na API: src/features/conta/conta.schema.js. */
const BOTH = ["novoAcesso", "novidades", "canalApp", "canalCelular", "canalEmail", "canalWhats", "silencio", "silencioDe", "silencioAte", "melhorar", "economia", "vibrar", "numero", "pushDepois"];
/** A aparência vale nas três áreas: hooks/useSharedLook.js. */
const LOOK = ["tema", "menu", "barra", "texto", "contraste", "movimento", "negrito", "leitura", "foco", "semana"];
const WORKER = ["guia", "distancia", "minimo", "liberadas", "funcoes", "dias", "periodos", "meta", "reserva", "ocultar", "comprovante", "localizacao", "fotoLojas", "perto", "lembrete", "pagamentos", "comunidade", "antes"];
const COMPANY = ["guia", "vagas", "chegadas", "horas", "faturas"];
const prefs = (area, of) => ({ area, of, later: true, send: (patch) => ["PATCH", "/conta/preferencias", patch] });
export const fields = [
  prefs("autonomo", [...BOTH, ...LOOK, ...WORKER]), prefs("empresa", [...BOTH, ...LOOK, ...COMPANY]), prefs("admin", ["guia", "conferidos", ...BOTH.slice(0, 11), ...LOOK]),
  // Só os novos vão: a lista inteira passaria do limite de 1.000.
  ...["autonomo", "empresa"].map((area) => ({ area, of: ["lidos"], later: true, send: ({ lidos }, before) => { const old = new Set(before.lidos), ids = lidos.filter((id) => !old.has(id)); return ids.length ? ["POST", "/avisos/lidos", { ids: ids.slice(0, 1000) }] : null; } })),
  { area: "admin", of: ["lidos"], later: true, send: ({ lidos }, before) => { const old = new Set(before.lidos), ids = lidos.filter((id) => !old.has(id)); return ids.length ? ["POST", "/equipe/avisos/lidos", { ids: ids.slice(0, 1000) }] : null; } },
  { of: ["aceite", "aceites"], send: ({ aceite }) => ["POST", "/termos/aceite", { versao: aceite }] },
  { of: ["nota", "notaTexto"], send: (patch, before) => ["PUT", "/app/nota", { nota: patch.nota ?? before.nota, notaTexto: patch.notaTexto ?? before.notaTexto ?? "" }] },
];
export const reads = {};
export const screens = {};
