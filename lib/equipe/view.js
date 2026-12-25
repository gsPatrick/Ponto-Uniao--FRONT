/** Junta os exemplos, o que veio das outras áreas e o que a equipe já fez. As telas leem só daqui. */
import { classState } from "@/lib/equipe/classes";
import samples from "@/lib/equipe/samples";
import { bookingsOf, cents, deadline, missionMoney, sum } from "@/lib/equipe/say";
import { textsOf } from "@/lib/equipe/texts";
import { readLive } from "@/services/equipe/live";
import { nowText } from "@/services/equipe/store";

const KINDS = ["pessoas", "empresas", "recargas", "repasses", "cadastros", "missoes", "disputas", "pedidos", "turmas", "alertas"];
const oldest = (k) => (a, b) => a[k].localeCompare(b[k]) || a.id.localeCompare(b.id);

export default function build(team, snap, shop, me) {
  const base = samples(team.tamanho, snap.day), live = team.tamanho === "vazio" ? {} : readLive(snap, shop, me);
  const get = (kind) => {
    const fresh = live[kind] || [], ids = new Set(fresh.map((x) => x.id));
    const kept = team.guardados.filter((g) => g.kind === kind && !ids.has(g.id));
    return [...fresh, ...kept, ...base[kind]].map((x) => (team.mudou[x.id] ? { ...x, ...team.mudou[x.id] } : x));
  };
  const v = Object.fromEntries(KINDS.map((k) => [k, get(k)]));
  v.empresas = v.empresas.map((e) => ({ ...e, unidades: e.unidades.map((u) => ({ ...u, saldo: cents(u.saldo + (e.vivo ? 0 : e.somou?.[u.id] || 0)) })), movimentos: [...(e.novos || []), ...e.movimentos] })).map((e) => ({ ...e, saldo: sum(e.unidades, "saldo") }));
  const people = new Map(v.pessoas.map((p) => [p.id, p])), shops = new Map(v.empresas.map((e) => [e.id, e]));
  v.textos = textsOf(team.mudou.textos);
  v.pessoa = (id) => people.get(id) || { id, nome: "Conta excluída", pix: null };
  v.empresa = (id) => shops.get(id) || { id, nome: "Empresa", unidades: [], movimentos: [] };
  v.conta = (p) => (p.area === "empresa" ? v.empresa(p.conta) : v.pessoa(p.conta));
  v.unidade = (id, u) => v.empresa(id).unidades.find((x) => x.id === u)?.nome || u;
  v.agora = nowText();
  /** As missões que esta pessoa ainda vai fazer ou está fazendo, da mais próxima à mais distante. */
  v.reservas = (id) => bookingsOf(v.missoes, id).map((m) => { const e = v.empresa(m.empresa); return { ...m, loja: e.nome, unidadeNome: v.unidade(m.empresa, m.unidade), telefone: e.telefone, email: e.email }; });
  v.alertas.sort((a, b) => a.em.localeCompare(b.em));
  v.dia = snap.day;

  const weekly = v.repasses.filter((r) => r.tipo === "semanal"), early = v.repasses.filter((r) => r.tipo === "antecipado");
  const open = (l) => l.filter((r) => r.situacao === "enviando");
  v.semana = { todos: weekly, falta: open(weekly), feitos: weekly.filter((r) => r.situacao === "pago"), voltaram: weekly.filter((r) => r.situacao === "falhou") };
  v.antes = open(early).map((r) => ({ ...r, prazo: deadline(r, v.agora) })).sort((a, b) => a.prazo.until.localeCompare(b.prazo.until));
  v.antecipacoes = [...v.antes, ...early.filter((r) => r.situacao !== "enviando")];
  v.semChave = v.pessoas.filter((p) => !p.pix && p.receber > 0);
  v.filas = {
    recargas: v.recargas.filter((r) => r.fase === "conferencia").sort(oldest("informadaEm")),
    semana: v.semana.falta, antecipacoes: v.antes,
    cadastros: v.cadastros.filter((c) => c.situacao === "analise").sort(oldest("enviadoEm")),
    disputas: v.disputas.filter((d) => !d.decisao),
    pedidos: v.pedidos.filter((p) => ["enviado", "atendimento"].includes(p.situacao)).sort(oldest("em")),
  };
  v.filas.alertas = v.alertas.filter((a) => a.situacao === "aberto");
  v.filas.turmas = v.turmas.filter((t) => classState(t).id === "marcar");
  const alive = v.missoes.map(missionMoney), held = sum(alive, "held");
  const saldo = sum(v.empresas, (e) => sum(e.unidades, (u) => Math.max(0, u.saldo)));
  // O Pix da semana de quem veio da outra área já está dentro do valor confirmado dela.
  const waiting = sum(v.repasses.filter((r) => r.situacao !== "pago" && !(r.vivo && r.tipo === "semanal")), "total"), confirmed = sum(v.pessoas, "receber");
  v.caixa = { saldo, devendo: sum(v.empresas, (e) => sum(e.unidades, (u) => Math.max(0, -u.saldo))), reservado: held, pessoas: cents(waiting + confirmed), confirmado: confirmed, fila: waiting, total: cents(saldo + held + waiting + confirmed) };
  v.previsto = { taxa: sum(alive, "heldFee"), missoes: alive.filter((m) => m.heldFee > 0).length };
  v.ganhos = [...base.ganhos, ...team.extras.filter((x) => x.empresa).map((x) => ({ quantas: 0, ...x }))];
  // Horas confirmadas nas missões da outra área também já são ganho.
  v.missoes.filter((m) => m.vivo && m.taxa).forEach((m) => { const { paid, fee } = missionMoney(m); if (fee) v.ganhos.push({ mes: m.date.slice(0, 7), empresa: m.empresa, quantas: m.pessoas.filter((p) => p.ok).length, base: paid, taxa: fee }); });
  v.adiantados = [...base.adiantados, ...team.extras.filter((x) => !x.empresa)];
  v.registro = team.registro;
  v.tamanho = team.tamanho;
  return v;
}
