/** A cópia dos dados que a pessoa leva embora, igual em Configurações, em Documentos e na conta desativada. */
import { actor, can, ownMissions, seenBills, unitsOf } from "@/lib/company";
import download from "@/lib/download";
import { ownCopy } from "@/lib/worker";
import { link } from "@/services/live/ligar";
import { getSnapshot, personCard } from "@/services/missions";

const NAME = "ponto-uniao-meus-dados.json";

/** Autônomo: só o que é da pessoa. O recado da loja fica de fora, porque pode citar o nome de outra pessoa. */
function worker() {
  const data = ownCopy(getSnapshot());
  return { dados: { ...data, missoes: data.missoes.map(({ notes, ...m }) => m) } };
}
const BILLING = ["emailFatura", "pagamento", "pedido", "limite", "separar", "autoHoras", "contestadas", "modo"];
/** O saldo sai só das unidades que a pessoa cuida. */
const billing = (c, units, faturas) => ({
  faturas, saldo: Object.fromEntries(Object.entries(c.wallet || {}).filter(([id]) => units.some((u) => u.id === id))),
  movimentos: (c.moves || []).filter((m) => units.some((u) => u.id === m.unit)),
});
/** Quem não responde pela conta leva o próprio cadastro, as unidades que cuida e, se cuida do dinheiro, a cobrança. */
function manager(s) {
  const { id, nome, email, papel } = actor(s);
  return {
    gestor: { id, nome, email, papel }, unidades: unitsOf(s),
    ...(can(s, "dinheiro") && { cobranca: Object.fromEntries(BILLING.filter((k) => k !== "limite" || !actor(s).unidade).map((k) => [k, s[k]])), ...billing(getSnapshot().company, unitsOf(s), seenBills(getSnapshot().company.invoices, s)) }),
  };
}
/** Empresa inteira: cadastro, missões, cobrança e o que ela marcou sobre a equipe. */
function company(s) {
  const { missions, company: c } = getSnapshot();
  const all = missions.flatMap((m) => m.people);
  const who = (ids = []) => ids.map((id) => ({ id, nome: all.find((p) => p.id === id)?.name || personCard(id)?.name || "" }));
  return { configuracoes: s, missoes: ownMissions(missions, s.unidades), faturas: c.invoices, saldo: c.wallet || {}, movimentos: c.moves || [], favoritos: who(c.favorites), naoRecebe: who(c.blocked) };
}
function copyNow(area, store) {
  const s = store.get();
  const data = area !== "empresa" ? { configuracoes: s, ...worker() } : can(s, "conta") ? company(s) : manager(s);
  download(NAME, JSON.stringify(data, null, 2), "application/json");
}
/** Com a API, a cópia é a dela, com tudo o que ela guarda. */
export const saveCopy = link("copyData", copyNow);
