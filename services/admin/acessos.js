/** Contas que a pessoa já excluiu. Dela só resta o código e, pelo prazo da regra, os registros de acesso. Rota: POST /registros-de-acesso. */
import { addDays, today } from "@/lib/missions";
import { fail, live, record } from "@/services/admin/store";
import { link, linkRead } from "@/services/live/ligar";
import { rulesNow } from "@/services/rules";

const HOW = { novo: 0, poucos: 0, comum: 2, muitos: 40 }, DAY = 864e5;
const NONE = [];
export const excluidasNow = linkRead("excluidasNow", live((s) => Array.from({ length: HOW[s.volume] }, (_, i) => ({ id: `x${i}`, codigo: `c${String(4821 + i * 137).padStart(6, "0")}`, nome: "Conta excluída", excluidaEm: new Date(s.em - (9 + i * 6) * DAY).toISOString() }))), () => NONE);
/** Só quantas são, para a etiqueta: a lista abre quando alguém toca nela, e aí fica no registro. */
export const excluidasTotal = linkRead("excluidasTotal", () => excluidasNow().length, () => 0);
export const semExcluidas = () => NONE;
/** O IP e as horas. Cada consulta fica no registro da equipe, mesmo quando não há mais nada guardado. */
export const seeAccess = link("seeAccess", (id, motivo) => {
  const c = excluidasNow().find((x) => x.id === id) || fail("nao-existe", "Esta conta não está mais aqui.", 404), text = (motivo || "").trim();
  if (text.length < 10) fail("dado-invalido", "Diga por que precisa ver, em pelo menos 10 letras.", 400);
  const guardaMeses = rulesNow().values.ACCESS_KEEP, out = Date.parse(c.excluidaEm), n = Number(id.slice(1));
  const itens = Array.from({ length: 3 + (n % 3) }, (_, i) => ({ ip: `203.0.113.${7 + n + i}`, entrouEm: new Date(out - (2 + i * 9) * DAY).toISOString(), ultimoAcesso: new Date(out - i * 9 * DAY).toISOString() })).filter((x) => x.ultimoAcesso.slice(0, 10) >= addDays(today(), -30 * guardaMeses));
  record("acessos", "acesso.ver-registros", [{ id, nome: `${c.nome}, código ${c.codigo}`, alvo: id, detalhe: { motivo: text } }]);
  const guarda = rulesNow().values.PAPERS_KEEP, ate = addDays(c.excluidaEm.slice(0, 10), 30 * guarda);
  const documentos = guarda && ate > today() ? ["Documento, frente", "Documento, verso", "Selfie"].map((nome, i) => ({ id: `${id}-d${i}`, nome, ate })) : [];
  return { guardaMeses, itens, documentos };
});
