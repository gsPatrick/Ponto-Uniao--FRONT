/**
 * A caixa de entrada provisória: os e-mails do sistema, enquanto não há servidor de e-mail.
 * Quem liga e desliga é a API (EMAIL_MODO=caixa). Na demonstração, mostra mensagens de exemplo.
 */
import { api, LIVE } from "@/lib/api";
import { DEMO_CODE } from "@/services/auth";

const text = (v) => (typeof v === "string" ? v : "");
const row = (m) => ({ id: text(m?.id), subject: text(m?.assunto) || "Sem assunto", preview: text(m?.previa), at: text(m?.em), read: !!m?.lida, code: text(m?.codigo), valid: !!m?.vale, until: text(m?.venceEm) });
const rows = (l) => (Array.isArray(l) ? l.map(row).filter((m) => m.id) : []);

const ago = (min) => new Date(Date.now() - min * 6e4).toISOString();
const sample = (assunto, titulo, corpo) => `<!doctype html><html><body style="margin:0;padding:32px;background:#f1f4fb;font-family:sans-serif;color:#12235a"><h1 style="font-size:28px">${titulo}</h1><p style="font-size:16px;line-height:1.5">${corpo}</p></body></html>`;
const demo = [
  { id: "1", assunto: `${DEMO_CODE} é o seu código`, previa: "Use este código para entrar.", em: ago(1), lida: false, codigo: DEMO_CODE, vale: true, venceEm: ago(-9), html: sample("", DEMO_CODE, "Use este código para entrar.") },
  { id: "2", assunto: "Seu Pix foi enviado", previa: "O dinheiro já está na sua chave.", em: ago(1500), lida: true, codigo: "", vale: false, venceEm: "", html: sample("", "Seu Pix foi enviado", "O dinheiro já está na sua chave.") },
];
let open = "";

/** { on, email, messages }. Sem resposta, `on` é falso: ninguém ganha um atalho que não abre. */
export async function inbox() {
  if (!LIVE) return { on: true, email: open, messages: open ? rows(demo) : [] };
  const r = await api("GET", "/caixa");
  return { on: r?.ligada === true, email: text(r?.email), messages: rows(r?.mensagens) };
}
export const inboxOn = () => (LIVE ? inbox().then((r) => r.on, () => false) : Promise.resolve(false));
export async function openInbox({ email, password }) {
  if (!LIVE) { open = email; return { email, messages: rows(demo) }; }
  const r = await api("POST", "/caixa/entrar", { email, senha: password });
  return { email: text(r?.email) || email, messages: rows(r?.mensagens) };
}
export async function closeInbox() { open = ""; if (LIVE) await api("POST", "/caixa/sair", {}); }
export async function readMail(id) {
  const m = LIVE ? await api("GET", `/caixa/${id}`) : demo.find((d) => d.id === id);
  if (!LIVE) m.lida = true;
  return { ...row({ ...m, lida: true }), html: text(m?.html), text: text(m?.texto) };
}
