/** Convite de gestor. Na demonstração, os convites são os da Conta da empresa, neste navegador. Com a API, o endereço leva um código secreto, e só ela sabe de quem é. */
import { api, LIVE } from "@/lib/api";
import { ACCESS } from "@/lib/company";
import { addScreen, redraw, refresh } from "@/services/live/base";
import { DEMO_MAIL, keepKind } from "@/services/auth";
import { companyDraft } from "@/services/onboarding";
import { companyStore } from "@/services/settings";

const SPAN = 1100;
const CODE = /^g\d+$/;
const refuse = (code, status, message) => Object.assign(new Error(message), { code, status });

let live = null, coming = null, accepted = false; // com a API: live é a situação que ela respondeu
const token = () => new URLSearchParams(window.location.search).get("g") || "";
let last = { settings: { gestores: [] } };
if (LIVE) addScreen(/^\/convite\/?$/, async () => {
  if (accepted) return last; // já aceito: a tela ainda comemora com os dados do convite
  const id = token(), r = id ? await api("GET", `/convites/${encodeURIComponent(id)}`).catch((e) => { if (e.status === 400) return { situacao: "invalido" }; throw e; }) : { situacao: "invalido" }; // 400: o endereço não tem a forma de um código
  if (!r || (r.situacao === "aberto" && !ACCESS[r.papel])) throw Object.assign(new Error("Não deu certo. Tente de novo."), { code: "resposta-invalida" }); // papel que esta tela não conhece
  const place = r.unidade ? "unidade" : "";
  live = r.temConta ? "temConta" : r.situacao || "invalido"; // sem situação, a página esperaria para sempre
  // No formato da Conta da empresa, que é de onde a tela lê.
  return (last = { settings: r.situacao === "aberto" ? { nome: r.empresa ?? "", foto: r.foto ?? "", unidades: place ? [{ id: place, nome: r.unidade }] : [], gestores: [{ id, nome: r.nome ?? "", email: r.email ?? "", papel: r.papel, unidade: place, convite: true }] } : { gestores: [] } });
});
const STATES = ["aberto", "usado", "vencido", "cancelado", "temConta"];

/** aberto | usado | vencido | cancelado | invalido | temConta (o e-mail já abre outra empresa). */
export function inviteState(id, guest) {
  if (LIVE) {
    // Antes da resposta, ninguém diz que o convite não vale: a página espera (Suspense, em app/convite/page.js).
    if (!live) throw (coming ??= refresh("empresa"));
    return STATES.includes(live) ? live : "invalido";
  }
  if (!guest) return CODE.test(id) ? "cancelado" : "invalido";
  if (!guest.convite) return "usado";
  if (guest.conviteVenceEm && new Date(guest.conviteVenceEm) < new Date()) return "vencido";
  return guest.email.toLowerCase() === DEMO_MAIL.taken ? "temConta" : "aberto";
}
const REFUSED = {
  usado: ["convite-usado", 409, "Este convite já foi usado."],
  vencido: ["convite-vencido", 410, "Este convite venceu. Peça outro a quem convidou você."],
  cancelado: ["convite-cancelado", 410, "Este convite não vale mais."],
  invalido: ["nao-existe", 404, "Não achamos este convite."],
  temConta: ["email-ocupado", 409, "Este e-mail já tem acesso a uma empresa. Peça o convite em outro e-mail."],
};
/** Lê de novo na hora: a empresa pode ter cancelado enquanto a pessoa preenchia. A senha não vai para lugar nenhum. */
export async function acceptInvite({ id, name, password, acceptedVersion }) {
  if (LIVE) {
    try { await api("POST", `/convites/${encodeURIComponent(id)}/aceitar`, { nome: name, senha: password, aceite: acceptedVersion }); } catch (e) {
      const now = { "convite-usado": "usado", "convite-vencido": "vencido", "convite-cancelado": "cancelado", "nao-existe": "invalido", "email-ocupado": "temConta" }[e.code];
      if (now) { live = now; redraw("empresa"); }
      throw e;
    }
    accepted = true;
    keepKind("empresa");
    companyDraft.clear();
    return;
  }
  await new Promise((r) => setTimeout(r, SPAN));
  const { gestores } = companyStore.get();
  const state = inviteState(id, gestores.find((g) => g.id === id));
  if (state !== "aberto") throw refuse(...REFUSED[state]);
  if (!companyStore.save({ gestores: gestores.map((g) => (g.id === id ? { ...g, nome: name, convite: false } : g)), quem: id, guia: "dados" })) throw refuse("sem-espaco", 422, "Não deu para aceitar. Confira o espaço do aparelho e tente de novo.");
  keepKind("empresa");
  companyDraft.clear();
}
/** Este navegador já está com uma conta de empresa aberta? */
export const busyDevice = () => { try { return !!localStorage.getItem("ponto.sessao.empresa"); } catch { return false; } };
