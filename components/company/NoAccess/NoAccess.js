/** O papel da pessoa não alcança esta parte: explica por quê e diz a quem pedir. */
import Blank from "@/components/app/Blank/Blank";
import { ACCESS, actor, can } from "@/lib/company";

const SHOWN = 2;
/** Gestores que já entraram e podem fazer `what`. unit: só quem alcança essa unidade; "" pede quem cuida da empresa toda. */
export const whoCan = (settings, what, unit) => settings.gestores.filter((g) => !g.convite && (unit === undefined || !g.unidade || g.unidade === unit) && can({ ...settings, quem: g.id }, what));
/** "Peça a Sônia Prates ou a Rui Tavares." */
export function askText(settings, what, unit) {
  const list = whoCan(settings, what, unit).slice(0, SHOWN).map((g) => g.nome);
  return list.length ? `Peça a ${list.join(" ou a ")}.` : "Peça a quem é responsável pela conta.";
}

export default function NoAccess({ settings, what, title, children }) {
  const { nome, papel } = actor(settings);
  return <Blank title={title} text={`${nome} usa a conta como ${ACCESS[papel][0]}, e este papel não faz isso. ${askText(settings, what)}`}>{children}</Blank>;
}
