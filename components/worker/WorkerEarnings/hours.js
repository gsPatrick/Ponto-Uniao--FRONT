/** Horas por trás de um ganho. Só lê o que a missão guardou; as contas ficam em lib/. */
import { agreed, ruleOf, spanText } from "@/lib/missions";
import { hoursOf } from "@/lib/worker";
import { ME } from "@/services/missions";

const MINUTE = 1 / 60;
/** Um ganho com a missão ainda guardada usa as horas reais; os antigos, as que vieram junto dele ou o valor da função. */
export function workOf(item, missions) {
  const m = item.id && missions.find((x) => x.id === item.id);
  const me = m && m.people.find((p) => p.id === ME);
  if (!me || !m.rate) return { hours: hoursOf(item), cut: false, note: item.note || (item.bonus > 0 ? `Com ${item.bonus}% de adicional` : "") };
  const hours = item.pay / m.rate;
  const plan = agreed(m, me);
  const cut = hours < plan - MINUTE;
  const note = [cut && `Contou ${spanText(hours)} de ${spanText(plan)}`, m.bonus > 0 && `Com ${m.bonus}% de adicional`].filter(Boolean).join(". ");
  return { hours, cut, note, slack: Math.round(ruleOf(m, "TOLERANCE") * 60) }; // slack: minutos que não mudam o valor, pela regra desta missão
}
