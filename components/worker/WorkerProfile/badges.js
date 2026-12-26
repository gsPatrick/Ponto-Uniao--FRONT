/** Conquistas: cada uma é um lugar; o ponto cai quando a pessoa chega lá. As metas vêm do painel, em lib/metas.js. */
import metas from "@/lib/metas";
import { valores } from "@/lib/regras-agora";
import { presence, received, settledOnly } from "@/lib/worker";
import { reviews } from "@/services/missions";
import { freeRoles, openRoles } from "./sealData";

export const SHOWN = 6;
export const GROUPS = ["Missões", "Reputação", "Aprendizado", "Perfil"];

export default function badges(data, s) {
  const r = valores(), n = data.numeros; // da API: as listas daqui trazem só as mais novas
  const { done, missed } = presence(data), { rating } = data.worker;
  const list = () => reviews(data); // só se `numeros` não disser
  const feito = {
    feitas: done, funcoesFeitas: n?.funcoesFeitas ?? new Set(list().map((x) => x.role)).size, pixRecebidos: n?.pixRecebidos ?? settledOnly(received(data)).length,
    cincoEstrelas: n?.cincoEstrelas ?? list().filter((x) => x.stars === 5).length,
    // Função que abriu pela carteira de trabalho não é curso feito.
    cursos: data.worker.trainings.filter((id) => !s.carteira?.liberadas.includes(id)).length,
  };
  /** As que são sim ou não: [conseguiu, o que falta]. */
  const simNao = {
    "Presença certa": [done > 0 && !missed, done ? "Com falta" : "Ainda não"],
    "Muito bem avaliado": [rating >= r.GOAL_RATING, rating ? `Sua nota é ${rating.toLocaleString("pt-BR")}` : "Ainda sem nota"],
    "Rosto conhecido": [!!s.foto, "Ainda não"], "Boa apresentação": [!!s.bio && s.experiencias.length > 0, "Ainda não"],
  };
  const free = freeRoles(data).length;
  const all = metas(r, openRoles().length).map(({ group, name, text, max, conta }) => {
    const sim = simNao[name], has = sim ? Number(sim[0]) : name === "Portas abertas" ? free : feito[conta], now = n?.ganhas?.includes(name) ? max : Math.min(has, max); // ganhas: a meta subiu depois, e quem já tinha não perde
    return { group, name, text, now, max, ok: now >= max, left: sim ? sim[1] : `${now} de ${max}`, course: conta === "cursos" };
  });
  // Sem curso nenhum para fazer, a conquista que falta não teria como ser ganha. A que a pessoa já tem fica.
  return r.COURSES || r.CLASSES ? all : all.filter((b) => b.ok || !b.course);
}
