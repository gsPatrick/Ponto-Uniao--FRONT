/** Convite de gestor. Na demonstração, os convites são os da Conta da empresa, neste navegador. */
import { DEMO_MAIL, keepKind } from "@/services/auth";
import { companyDraft } from "@/services/onboarding";
import { companyStore } from "@/services/settings";

const SPAN = 1100;
const CODE = /^g\d+$/;
const refuse = (code, status, message) => Object.assign(new Error(message), { code, status });

/** aberto | usado | vencido | cancelado | invalido | temConta (o e-mail já abre outra empresa). */
export function inviteState(id, guest) {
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
export async function acceptInvite({ id, name }) {
  await new Promise((r) => setTimeout(r, SPAN));
  const { gestores } = companyStore.get();
  const state = inviteState(id, gestores.find((g) => g.id === id));
  if (state !== "aberto") throw refuse(...REFUSED[state]);
  if (!companyStore.save({ gestores: gestores.map((g) => (g.id === id ? { ...g, nome: name, convite: false } : g)), quem: id })) throw refuse("sem-espaco", 422, "Não deu para aceitar. Confira o espaço do aparelho e tente de novo.");
  keepKind("empresa");
  companyDraft.clear();
}
/** Este navegador já está com uma conta de empresa aberta? */
export const busyDevice = () => { try { return !!localStorage.getItem("ponto.sessao.empresa"); } catch { return false; } };
