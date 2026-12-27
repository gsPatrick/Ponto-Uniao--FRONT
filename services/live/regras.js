/**
 * As regras da API com os nomes daqui, para services/rules.js. O nome de cada uma na API está em lib/ruleList.js.
 * Autônomo e empresa recebem só as deles, já com os nomes da tela (`valores`). A equipe recebe todas, com os nomes da API.
 */
import { api } from "@/lib/api";
import { RULE } from "@/lib/ruleList";
import { FIRST_RULES } from "@/lib/rules";

const BY_API = Object.fromEntries(Object.values(RULE).map((r) => [r.api, r]));
const divide = (v, per) => (Array.isArray(v) ? v.map((x) => x / per) : v / per);
const times = (v, per) => (Array.isArray(v) ? v.map((x) => Math.round(x * per)) : Math.round(v * per));
const hasUnit = (r, v) => r.per && v !== null && v !== undefined;
const drop = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

/** Uma função da API como a tela lê, e de volta. A exceção de cada uma também troca de nome. */
export const roleIn = (f) => f && drop({ id: f.id, name: f.nome, rate: f.centavos / 100, training: f.curso || undefined, seal: f.conquista || undefined, inactive: f.ativa === false || undefined, rating: f.nota || undefined, text: f.texto || undefined, rules: f.regras && Object.keys(f.regras).length ? valuesIn(f.regras) : undefined });
const roleOut = (r) => drop({ id: r.id, nome: r.name, centavos: Math.round(r.rate * 100), curso: r.training || undefined, conquista: r.seal || undefined, ativa: r.inactive ? false : undefined, nota: r.rating || undefined, texto: r.text || undefined, regras: r.rules && Object.keys(r.rules).length ? valuesOut(r.rules) : undefined });
const one = (r, v) => (r.id === "ROLES" ? v.map(roleIn) : hasUnit(r, v) ? divide(v, r.per) : v);
/** { TOLERANCIA_MIN: 10 } vira { TOLERANCE: 0.1667 }. Regra que a tela ainda não conhece fica de fora. */
export const valuesIn = (values) => Object.fromEntries(Object.entries(values).filter(([k]) => BY_API[k]).map(([k, v]) => [BY_API[k].id, one(BY_API[k], v)]));
export const valuesOut = (values) => Object.fromEntries(Object.entries(values).map(([k, v]) => { const r = RULE[k]; return [r.api, k === "ROLES" ? v.map(roleOut) : hasUnit(r, v) ? times(v, r.per) : v]; }));
/** O histórico: [{ regra, item?, antes, depois }]. A ordem das funções não é uma regra para a tela. */
export const changesIn = (list) => (list ?? []).filter((m) => BY_API[m.regra] && m.item !== "(ordem)").map((m) => {
  const r = BY_API[m.regra], say = (v) => (v === null || v === undefined ? null : r.id === "ROLES" ? roleIn(v) : hasUnit(r, v) ? divide(v, r.per) : v);
  return { regra: r.id, ...(m.item && { item: m.item }), antes: say(m.antes), depois: say(m.depois) };
});
const versionIn = (v) => ({ versao: v.versao, em: v.em, por: v.por?.nome ?? "", motivo: v.motivo ?? "", mudou: changesIn(v.mudancas) });

/** Regra pela metade não vale: completar com o valor de exemplo mostraria à equipe uma taxa que não é a de agora. */
const lame = () => Object.assign(new Error("Não deu certo. Tente de novo."), { code: "resposta-invalida" });
function sound(r) {
  const rules = Array.isArray(r?.regras) && r.regras.length > 0 && r.regras.every((x) => typeof x?.regra === "string" && x.valor !== undefined && (x.valor !== null || !BY_API[x.regra] || FIRST_RULES[BY_API[x.regra].id] === null));
  if (!rules || !Array.isArray(r.funcoes) || !r.funcoes.every((f) => f?.id && typeof f.nome === "string" && Number.isFinite(f.centavos))) throw lame();
  return r;
}

/** O que cada área lê ao abrir: { version, values, em, por, motivo, history }. */
export async function readRules(area) {
  if (area !== "admin") {
    const r = await api("GET", "/regras", null, { area });
    return { version: r.versao, values: r.valores, em: r.atualizadaEm ?? "", por: "", motivo: "", history: (r.mudancas ?? []).map(versionIn) };
  }
  const [r, h] = await Promise.all([api("GET", "/equipe/regras", null, { area }), history(area)]);
  sound(r);
  return { version: r.versao, values: valuesIn({ ...Object.fromEntries(r.regras.map((x) => [x.regra, x.valor])), FUNCOES: r.funcoes, RECEBER: r.receber }), em: r.em, por: r.por?.nome ?? "", motivo: r.motivo, history: h };
}
async function history(area) {
  const all = [];
  for (let cursor = 0, n = 0; cursor !== null && cursor !== undefined && n < 50; n++) {
    const r = await api("GET", `/equipe/regras/historico?limite=100&cursor=${cursor}`, null, { area });
    all.push(...r.itens.map(versionIn)); cursor = r.proximo;
  }
  return all;
}
/** Uma versão antiga: a missão e a reserva seguem a do dia delas. */
export async function readVersion(area, version) {
  if (area !== "admin") return (await api("GET", `/regras/${version}`, null, { area })).valores;
  return valuesIn((await api("GET", `/equipe/regras/versoes/${version}`, null, { area })).valores);
}
/** Publica com os nomes da API e devolve com os daqui, também na recusa. */
export async function sendRules({ base, values, reason, password }) {
  try {
    const r = await api("POST", "/equipe/regras", { ...(base && { base }), valores: valuesOut(values), motivo: reason, ...(password && { senha: password }) }, { area: "admin" });
    return { version: r.versao, mudou: changesIn(r.mudancas) };
  } catch (e) {
    if (e.code === "regra-mudou") Object.assign(e, { version: e.extra?.versao, mudou: changesIn(e.extra?.mudancas) });
    const name = String(e.campo ?? "").split(".").find((p) => BY_API[p]);
    throw name ? Object.assign(e, { campo: BY_API[name].id }) : e;
  }
}
