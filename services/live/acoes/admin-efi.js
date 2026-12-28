/** Admin, conta Efí: conferência, Pix que esperam, comissão, saldo antigo e avisos. Formato em ./index.js. O que cada campo vira está em Maturacao/paginas/admin-efi.md. */
import { meNow } from "@/services/live/base";
import { resource } from "@/services/live/espiar";
import { ODD } from "@/services/live/problemas";
import { joined, listOf, money, since, words } from "@/services/live/painel";
import { GATEWAY } from "./admin-pessoas";

const E = "/equipe", G = `${E}/gateway`, list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []), when = (d) => (Number.isNaN(Date.parse(d)) ? null : d);
/** Só o dono lê. Para os outros, nem pergunta: a API recusaria. */
const mine = (r) => ({ now: () => (meNow()?.dono ? r.now() : null) }), gate = (r) => () => (meNow()?.dono ? r : { state: () => ({}) });
const inUse = (r) => list(r?.credenciais).find((c) => c.situacao === "ativa");
const efiNow = joined([mine(GATEWAY)], (r) => {
  const c = inUse(r), s = r?.saida;
  return { pronta: !!r, usada: !!c, ligado: r?.automatico === true, reserva: money(c?.reserva), saida: { parada: s?.parada === true, desde: when(s?.desde), motivo: words(s?.motivo), tentaEm: when(s?.tentaEm), esperam: list(s?.esperam).map((x) => ({ motivo: words(x.motivo), quantos: money(x.quantos), total: money(x.total), desde: when(x.desde) })).filter((x) => x.quantos > 0) } };
});
const SHARES = resource(`${G}/comissoes`, { empty: null }), BACK = listOf(`${E}/dinheiro/repasses?fila=pixVoltou`);
const sharesNow = joined([mine(SHARES)], (r) => ({ pronta: !!r, itens: list(r?.itens).map((x) => ({ id: x.id, semana: /^\d{4}-\d\d-\d\d/.test(x.semana) ? x.semana.slice(0, 10) : "", valor: money(x.valor), situacao: words(x.situacao), motivo: words(x.motivo), pagoEm: when(x.pagoEm) })) }));
const returnedNow = joined([BACK], (r) => r.itens.map((p) => ({ id: p.id, nome: words(p.nome) || "Sem nome", foto: words(p.foto), total: money(p.total) + money(p.voltou), desde: since(p.conferirDevolucao) })));
/** pix-devolvido fica de fora: esse já está em returnedNow, com a pessoa e o caminho para registrar. */
const efiProblemsNow = joined([ODD], (r) => r.itens.filter((p) => p.tipo !== "pix-devolvido").map((p) => ({ id: p.id, tipo: words(p.tipo), detalhe: p.detalhe && typeof p.detalhe === "object" ? p.detalhe : {}, quem: "", em: since(p.em) })));

const COUNT = ["naConta", "devido", "emVoo", "reserva", "comissao", "falta", "sobra", "aMais", "devolucoes"], OLD = ["total", "unidades", "empresas", "livreNaConta", "falta"];
/** Conta com número faltando não pode virar zero: diria que falta ou que sobra dinheiro. */
const whole = (keys) => (r) => { if (!r || !keys.every((k) => Number.isFinite(r[k]))) throw Object.assign(new Error("Não deu para ler a conta agora. Tente de novo."), { code: "resposta-invalida" }); return r; };
export default {
  checkEfi: { send: () => ["GET", `${G}/conferencia`], back: whole(COUNT), refresh: false },
  oldBalance: { send: () => ["GET", `${G}/passagem`], back: whole(OLD), refresh: false },
  passOld: { send: ({ senha, total }) => ["POST", `${G}/passagem`, { senha, total }] },
  askShare: { send: ({ senha }) => ["POST", `${G}/comissoes`, { senha }], back: (r) => ({ feita: r?.feita === true, porque: words(r?.porque) }) },
  retryOut: { send: () => ["POST", `${G}/saida/tentar`] },
  setReserve: { send: ({ senha, reserva }) => ["PUT", `${G}/credenciais/${encodeURIComponent(inUse(GATEWAY.now())?.id ?? "")}/reserva`, { senha, reserva }] },
  solveEfiProblem: { send: (id) => ["POST", `${E}/dinheiro/problemas/${encodeURIComponent(id)}/resolvido`] },
};
export const fields = [];
export const reads = { efiNow, sharesNow, returnedNow, efiProblemsNow };
export const screens = { "/admin/efi": [gate(GATEWAY), gate(SHARES), BACK, ODD] };
