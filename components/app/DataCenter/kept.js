/**
 * O que nasceu com as missões: horários, avaliações, bloqueios, favoritos, saldo e conversas.
 * Vale para a aba Meus dados e para o "quem vê o quê", nas duas áreas.
 */
import { ticketsOf } from "@/components/app/Support/tickets";
import { can, ownMissions } from "@/lib/company";
import { count } from "@/lib/missions";
import { LIFE } from "@/lib/rules";
import { brl } from "@/lib/themes";
import { mineOf } from "@/lib/worker";
import { reviews } from "@/services/missions";

const some = (n, one, many) => (n ? count(n, one, many) : "");
const timed = (p) => p.in != null || p.out != null;
const support = (s, who = "você") => ({ name: "Conversas com o suporte", value: some(ticketsOf(s).length, "pedido", "pedidos"), none: "Nenhuma", why: `Só ${who} e o suporte veem.` });

function worker(data, s) {
  const mine = mineOf(data.missions);
  const given = mine.filter(({ me }) => me.storeRating > 0).length;
  const extras = [s.camiseta, ...Object.values(s.mural || {}), ...(LIFE ? Object.values(s.vida || {}) : [])].filter(Boolean).length;
  return {
    fields: [{ title: "Missões e lojas", href: "/autonomo/missoes", action: "Ver missões", items: [
      { name: "Horário de entrada e saída", value: some(mine.filter(({ me }) => timed(me)).length), none: "Nenhum registro", why: "Calcula o valor da missão. A loja dela também vê." },
      { name: "Avaliações que você recebeu", value: some(data.worker.done ? reviews(data).length : 0, "avaliação", "avaliações"), none: "Nenhuma", why: "Empresas em que você reservar veem a nota e o comentário." },
      { name: "Avaliações que você fez", value: some(given, "avaliação", "avaliações"), none: "Nenhuma", why: "Ajudam outras pessoas a conhecer a loja." },
      { name: "Lojas que você não quer ver", value: some((s.lojasBloqueadas || []).length, "loja", "lojas"), none: "Nenhuma", why: "Tira as missões delas da sua lista. A loja não é avisada." },
      { name: "Missões que você acompanha", value: some((s.aviseMe || []).length, "missão", "missões"), none: "Nenhuma", why: "Avisa quando abrir um lugar." },
      { name: "Valores em análise", value: some((data.holds || []).length, "valor", "valores"), none: "Nenhum", why: "Guarda o motivo e a sua contestação." },
      ...(extras ? [{ name: LIFE ? "Camiseta, Comunidade e Vida" : "Camiseta e Comunidade", value: "Suas escolhas", why: "Fica só neste aparelho, na demonstração." }] : []),
      support(s),
    ] }],
    yes: ["Horário de entrada e saída na missão dela", "Avaliações que outras empresas fizeram"],
    no: ["Lojas que você não quer ver", "Conversas com o suporte"],
  };
}

function company(data, s) {
  const list = ownMissions(data.missions, s.unidades);
  const people = list.flatMap((m) => m.people);
  const c = data.company;
  const wallet = Object.values(c.wallet || {}).reduce((t, v) => t + v, 0);
  return {
    fields: [{ title: "Missões e equipe", href: "/empresa/missoes", action: "Ver missões", items: [
      { name: "Horários da equipe", value: some(people.filter(timed).length, "registro", "registros"), none: "Nenhum registro", why: "Entrada e saída de cada pessoa. Calculam o valor da missão." },
      { name: "Avaliações que a empresa fez", value: some(people.filter((p) => p.rating > 0).length, "avaliação", "avaliações"), none: "Nenhuma", why: "Outras empresas também veem, no perfil da pessoa." },
      { name: "Profissionais favoritos", value: some((c.favorites || []).length, "pessoa", "pessoas"), none: "Nenhum", why: "Só a sua empresa vê." },
      { name: "Pessoas que a empresa não recebe", value: some((c.blocked || []).length, "pessoa", "pessoas"), none: "Nenhuma", why: "Elas deixam de ver as missões. Só a sua empresa vê esta lista." },
      { name: "Quem publicou cada missão", value: some(list.filter((m) => m.by).length), none: "Nenhuma missão", why: "Nome do gestor, data e hora." },
      ...(can(s, "dinheiro") && (wallet > 0 || (c.moves || []).length) ? [{ name: "Saldo das unidades", value: brl(wallet), why: "Recargas, missões pagas e estornos." }] : []),
      support(s, "a empresa"),
    ] }],
    yes: ["Avaliações que outras pessoas fizeram"],
    no: ["Favoritos e quem a empresa não recebe"],
  };
}

const kept = (area, data, settings) => (area === "empresa" ? company : worker)(data, settings);
export default kept;
