/** Conversas com a equipe, pedidos sobre os dados, seguro e envio de documento, iguais nas duas áreas. Frente 2. Formato em ./index.js. */
import { areaNow } from "@/services/live/base";
import { sendTo } from "@/services/live/enviar";

const HELP = "/suporte/pedidos";
const filesOf = (x) => (x.anexos ?? []).map((a) => a.id);
/** Escreveu, encerrou ou reabriu. Quem diz a situação é a API: mensagem nova já reabre a espera. */
async function talk(call, now, before) {
  const said = (now.conversa ?? []).slice((before.conversa ?? []).length).filter((m) => m.de === "voce");
  for (const m of said) await call("POST", `${HELP}/${now.id}/mensagens`, { texto: m.texto ?? "", anexos: filesOf(m) });
  if (!said.length && now.situacao !== before.situacao) await call("PATCH", `${HELP}/${now.id}`, { situacao: now.situacao === "encerrado" ? "encerrado" : "reaberto" });
}
/** A tela guarda a lista inteira. A API recebe só o que mudou: o que nasceu, o que saiu e o que foi dito. */
const tickets = (key, open, drop) => ({ of: [key], run: async (call, patch, all) => {
  const now = patch[key], before = all[key];
  for (const x of now) { const old = before.find((o) => o.id === x.id); if (!old) await call(...open(x)); else if (old !== x) await talk(call, x, old); }
  for (const x of before) if (!now.some((o) => o.id === x.id)) await call("DELETE", drop(x));
} });
export const fields = [
  tickets("chamados", (c) => (c.tipo === "revisao" ? ["POST", "/conta/revisao", { texto: c.texto }] : ["POST", HELP, { tipo: c.tipo, assunto: c.assunto, texto: c.texto, onde: c.onde ?? "", anexos: filesOf(c) }]), (c) => `${HELP}/${c.id}`),
  tickets("pedidos", (p) => (p.tipo === "seguro" ? ["POST", "/seguro/pedidos", p.dados] : ["POST", "/lgpd/pedidos", { tipo: p.tipo, texto: p.texto ?? "" }]), (p) => `/${p.tipo === "seguro" ? "seguro" : "lgpd"}/pedidos/${p.id}`),
];
export default {
  /** O documento que a equipe pediu: o arquivo chega primeiro, e só depois ele entra em análise. */
  sendDocument: { run: async (call, doc, file, mark, trocar = false) => {
    const path = `/documentos/${encodeURIComponent(doc)}`, { id } = await sendTo(areaNow(), ["POST", path, { trocar }], file);
    await call("POST", `${path}/confirmar`, { arquivo: id, trocar });
  } },
};
export const reads = {};
export const screens = {};
