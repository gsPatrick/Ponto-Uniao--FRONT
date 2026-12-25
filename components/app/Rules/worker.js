/** Os números que o autônomo vê em Regras. Nada do que a empresa paga entra aqui. */
import { score } from "@/lib/worker";
import { SEALS } from "@/lib/rules";
import autonomo from "@/lib/regras-texto/autonomo";

/** A pontuação sem nada feito diz quanto vale cada parte. */
const SCORE = score({ worker: { rating: 0, done: 0 }, missions: [] }).parts.map((p) => [p.name, p.max]);
export default (r) => autonomo({ ...r, SEALS, SCORE });
