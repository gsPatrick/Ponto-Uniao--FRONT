/**
 * O que falta para cada conquista que abre missões especiais. Os critérios são de
 * lib/worker: aqui só se pergunta "e se?" a eles, para nenhum número ser repetido.
 */
import { ROLES, count } from "@/lib/missions";
import { SEALS } from "@/lib/rules";
import { available, grade, hasSeal, presence, qualifies } from "@/lib/worker";

const FAR = 400; // missões à frente que vale a pena testar
const TOP = 5;
const as = (data, change) => ({ ...data, worker: { ...data.worker, ...change } });

function steps(data, id) {
  const { rating, done } = data.worker;
  const later = done + FAR;
  const list = [];
  // Só fala da nota se ela pesar nesta conquista.
  if (!hasSeal(as(data, { rating: 0, done: later }), id)) {
    const ok = hasSeal(as(data, { done: later }), id);
    list.push({ ok, text: ok ? `Sua nota é ${grade(data.worker)}` : rating ? `Sua nota é ${grade(data.worker)} e precisa subir` : "Você ainda não tem nota" });
  }
  let left = 0;
  while (left < FAR && !hasSeal(as(data, { rating: TOP, done: done + left }), id)) left += 1;
  const clean = presence(data).missed > 0 ? " sem nova falta" : "";
  list.push({ ok: !left, text: left ? `${left === 1 ? "Falta" : "Faltam"} ${count(left)}${clean}` : `${count(done)} na conta` });
  return list;
}

export default function sealList(data) {
  const open = available(data.missions);
  return SEALS.map((s) => ({
    ...s,
    ok: hasSeal(data, s.id),
    steps: steps(data, s.id),
    roles: openRoles().filter((r) => r.seal === s.id).map((r) => ({ ...r, jobs: open.filter((m) => m.role === r.id).length })),
    // Vagas de outras funções em que a loja pediu esta conquista.
    asked: open.filter((m) => m.needs?.seal === s.id && !ROLES.some((r) => r.id === m.role && r.seal === s.id)).length,
  }));
}
/** As que recebem missão nova. A que a equipe desligou não conta nem pede curso. Lida na hora: a equipe troca as funções. */
export const openRoles = () => ROLES.filter((r) => !r.inactive);
/** Funções que a pessoa já pode reservar, contando curso e conquista. */
export const freeRoles = (data) => openRoles().filter((r) => qualifies({ role: r.id }, data));
