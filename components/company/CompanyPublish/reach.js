/**
 * Quantas pessoas que já trabalharam na empresa podem reservar a missão.
 * Só conta quem a base conhece. As regras são as mesmas do autônomo, em lib/worker.js.
 */
import { role } from "@/lib/missions";
import { hasSeal, lowRating, needsTraining, qualifies } from "@/lib/worker";
import { ME, personCard } from "@/services/missions";

const SCALE = 20; // a presença vem em porcentagem; com mais missões, a conta de faltas fica inteira
/** O perfil no formato que as regras leem. */
const asData = ({ rating, done, trainings }, absences = 0) => ({
  worker: { rating, done, trainings }, missions: Array.from({ length: absences }, () => ({ date: "", start: 0, people: [{ id: ME, status: "falta" }] })),
});
const withSeal = (card, id) => hasSeal(id === "pontual" ? asData({ ...card, done: card.done * SCALE }, Math.round(card.done * SCALE * (100 / card.presence - 1))) : asData(card), id);

/** Quem já terminou uma missão aqui e não está bloqueado. */
export function knownPeople(list, blocked = []) {
  const found = new Map(list.flatMap((m) => m.people.filter((p) => p.status === "finalizada" && !blocked.includes(p.id)).map((p) => [p.id, p.name])));
  return [...found].map(([id, name]) => personCard(id, name));
}
export const reach = (people, roleId, needs, data) => {
  const m = { role: roleId, needs };
  return people.filter((p) => (p.id === ME ? qualifies(m, data)
    : !needsTraining(m, p.trainings) && !lowRating(m, asData(p)) && [role(roleId).seal, needs?.seal].filter(Boolean).every((id) => withSeal(p, id)))).length;
};
