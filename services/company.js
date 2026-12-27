/** Unidades, gestores e jeito de pagar da empresa. Recusa com os mesmos códigos da API; ligar a API muda só este arquivo. */
import { actor, ownMissions } from "@/lib/company";
import { isOver } from "@/lib/missions";
import { phaseOf } from "@/lib/topup";
import { link, linkRead } from "@/services/live/ligar";
import { getSnapshot } from "@/services/missions";
import { rulesNow } from "@/services/rules";
import { companyStore } from "@/services/settings";

const DAY = 864e5;
const LAST = "É a única pessoa com este papel, então não dá para remover nem trocar. Antes, torne outro gestor Responsável.";
const refuse = (code, message, status = 409) => Object.assign(new Error(message), { code, status });
const get = () => companyStore.get();
/** O prazo da regra de agora. O convite guarda a data dele. */
const until = () => new Date(Date.now() + (rulesNow().values.INVITE_DAYS ?? 7) * DAY).toISOString();
const owners = () => get().gestores.filter((g) => g.papel === "dono" && !g.convite);
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

async function saveUnitNow(u) {
  const { unidades } = get();
  if (unidades.some((x) => x.id !== u.id && same(x.nome, u.nome))) throw refuse("nome-repetido", "Já existe uma unidade com este nome.");
  if (u.id) return companyStore.save({ unidades: unidades.map((x) => (x.id === u.id ? u : x)) });
  // O autônomo lê o id junto com a loja, então ele é o próprio nome, sem repetir.
  let id = u.nome;
  for (let n = 2; unidades.some((x) => x.id === id); n++) id = `${u.nome} ${n}`;
  companyStore.save({ unidades: [...unidades, { ...u, id }] });
}
/** O que impede de remover a unidade; vazio, dá para remover. */
export function unitStop(id, { missions, company }, { unidades, gestores = [] }) {
  const open = ownMissions(missions, unidades).filter((m) => m.unitId === id && !isOver(m)).length;
  if (unidades.length === 1) return ["ultima-unidade", "A empresa precisa de pelo menos uma unidade."];
  if (open) return ["missao-aberta", `Para remover, espere terminar ou cancele ${open === 1 ? "a missão aberta" : `${open} missões abertas`} aqui.`];
  if ((company.recargas || []).some((r) => r.unit === id && ["aguardando", "conferencia"].includes(phaseOf(r)))) return ["recarga-aberta", "Há uma recarga em aberto nesta unidade. Cancele a recarga ou espere a nossa conferência."];
  if (company.wallet?.[id]) return ["com-saldo", "Esta unidade ainda tem saldo. Use o saldo ou fale com o suporte antes de remover."];
  // Sem unidade, o gestor veria todas.
  const care = gestores.filter((g) => g.unidade === id);
  if (care.length) return ["com-gestor", `${care.length === 1 ? `${care[0].nome} cuida` : `${care.length} gestores cuidam`} só desta unidade. Em Gestores, escolha outra unidade ou tire o acesso antes de remover.`];
  return null;
}
async function removeUnitNow(id) {
  const stop = unitStop(id, getSnapshot(), get());
  if (stop) throw refuse(...stop, 422);
  companyStore.save({ unidades: get().unidades.filter((x) => x.id !== id) });
}

const free = (g) => { if (get().gestores.some((x) => x.id !== g.id && same(x.email, g.email))) throw refuse("email-repetido", "Este e-mail já tem acesso."); };
const edit = (id, change) => companyStore.save({ gestores: get().gestores.map((g) => (g.id === id ? { ...g, ...change } : g)) });
/** Convite novo. Trocar o e-mail ou reenviar também gera outro, e o endereço antigo deixa de valer. */
async function inviteManagerNow(g) {
  free(g);
  const made = { ...g, id: `g${Date.now()}`, convite: true, conviteVenceEm: until() };
  companyStore.save({ gestores: [...get().gestores, made] });
  return made;
}
async function resendInviteNow(id) {
  const g = get().gestores.find((x) => x.id === id);
  if (!g?.convite) throw refuse("convite-usado", "Esta pessoa já entrou.", 422);
  const made = { ...g, id: `g${Date.now()}`, conviteVenceEm: until() };
  edit(id, made);
  return made;
}
/** Devolve o gestor; com `novo`, o e-mail do convite mudou e há outro endereço para mandar. */
async function saveManagerNow(g) {
  const old = get().gestores.find((x) => x.id === g.id);
  if (!old) throw refuse("nao-existe", "Não encontramos este gestor.", 404);
  if (old.papel === "dono" && g.papel !== "dono" && owners().length === 1) throw refuse("unico-responsavel", LAST, 422);
  if (!same(old.email, g.email)) {
    if (!old.convite) throw refuse("email-da-pessoa", "Só a própria pessoa muda o e-mail com que entra, em Configurações.", 422);
    free(g);
    edit(g.id, { nome: g.nome, email: g.email, papel: g.papel, unidade: g.unidade });
    return { ...(await resendInvite(g.id)), novo: true };
  }
  edit(g.id, { nome: g.nome, papel: g.papel, unidade: g.unidade });
  return g;
}
async function removeManagerNow(id, wasInvite) {
  const { gestores, quem } = get();
  const g = gestores.find((x) => x.id === id);
  if (!g) throw refuse("nao-existe", "Não encontramos este gestor.", 404);
  if (wasInvite && !g.convite) throw refuse("ja-entrou", "Esta pessoa acabou de entrar. Atualize e tente de novo.");
  const others = owners().filter((x) => x.id !== id);
  if (g.papel === "dono" && !others.length) throw refuse("unico-responsavel", LAST, 422);
  // Quem se remove deixa a conta com outro Responsável.
  companyStore.save({ gestores: gestores.filter((x) => x.id !== id), ...(quem === id && { quem: others[0]?.id || "" }) });
}
/** O que impede quem usa a conta de sair, ou null. `others`: já há a quem passar o papel. Convite pendente não conta. */
export function leaveStop(settings) {
  const me = actor(settings), rest = settings.gestores.filter((g) => g.id !== me.id && !g.convite);
  return me.papel !== "dono" || rest.some((g) => g.papel === "dono") ? null : { others: rest.length > 0 };
}
/** Sair da empresa. Na API é a mesma rota de remover, com o próprio id: revoga, nunca apaga. */
const leaveCompanyNow = () => removeManager(actor(get()).id);
async function savePayModeNow(modo) { companyStore.save({ modo }); }

/** Simular: um convite que ninguém aceitou a tempo. */
const LATE = "g900";
export const hasLateInvite = (s) => s.gestores.some((g) => g.id === LATE);
export function demoLateInvite(on) {
  const rest = get().gestores.filter((g) => g.id !== LATE);
  companyStore.save({ gestores: on ? [...rest, { id: LATE, nome: "Otávio Lins", email: "otavio@exemplo.com", papel: "financeiro", unidade: "", convite: true, conviteVenceEm: new Date(Date.now() - DAY).toISOString() }] : rest });
}

/* Com a API ligada, cada uma vai para o endereço dela: services/live/acoes/empresa.js. */
export const saveUnit = link("saveUnit", saveUnitNow);
export const removeUnit = link("removeUnit", removeUnitNow);
export const inviteManager = link("inviteManager", inviteManagerNow);
export const resendInvite = link("resendInvite", resendInviteNow);
export const saveManager = link("saveManager", saveManagerNow);
export const removeManager = link("removeManager", removeManagerNow);
export const leaveCompany = link("leaveCompany", leaveCompanyNow);
export const savePayMode = link("savePayMode", savePayModeNow);
/** O caminho do convite, para copiar. `until`: até quando vale. */
export const inviteLink = linkRead("inviteOf", (id) => `/convite?g=${encodeURIComponent(id)}`, () => "");
