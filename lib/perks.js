/** O que a loja oferece além do valor. A lista vem do painel (services/config.js); a missão publicada mostra o nome do dia dela. */
import { nameIn } from "@/lib/config/listas";
import { needsShirt } from "@/lib/booking";
import { configAt, configNow } from "@/services/config";
import { rulesFor } from "@/services/rules";

export const perksNow = () => configNow().opcoes.oferece;
const find = ({ opcoes, desligados }, id) => nameIn(opcoes.oferece, id, desligados.oferece);
/** when: quando a missão foi publicada; sem isso, o nome de agora. */
export const perkName = (id, when) => find(configAt(when), id) || find(configNow(), id) || id;
/** A API já manda os nomes do dia em `perkNames`. */
export const perkNames = (m) => m.perkNames ?? (m.perks || []).map((id) => perkName(id, m.at));

/** O que toda missão avisa, sem a loja escrever. O que a loja oferece tira o aviso contrário: com refeição, ninguém lê "leve a sua comida". */
const GIVEN = { comida: "refeicao", transporte: "transporte" };
export const remindersOf = ({ role, perks = [] }) => configNow().opcoes.lembretes.filter(([id]) => (id === "camiseta" ? needsShirt(rulesFor(role)) : !GIVEN[id] || !(perks || []).includes(GIVEN[id])));
