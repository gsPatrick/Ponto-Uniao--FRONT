/** O que o retrato da empresa ganha antes de chegar às telas, e o que elas leem à parte: missão fora da janela da base, extrato inteiro, notas e pessoas. */
import { settingsNow } from "@/services/live/base";
import { firstPage, next, pagesOf } from "@/services/live/endereco";
import { resource } from "@/services/live/espiar";

const AREA = "empresa", page = (p) => `/empresa/${p}`;
const here = () => (typeof window === "undefined" ? "" : window.location.pathname);
/** A base traz 60 dias para trás e 14 para a frente. As telas que contam ou listam tudo pedem o resto. */
const [OLD, NEXT] = ["encerradas", "proximas"].map((aba) => resource((at) => `/empresa/missoes?aba=${aba}&inteiras=sim&limite=100${next(at)}`));
const MOVES = resource((at) => `/empresa/saldo?limite=200${next(at)}`);
const NOTES = resource((at) => `/empresa/avaliacoes?limite=50${next(at)}`);
const CAME = resource((at) => `/empresa/pessoas?tipo=vieram&limite=100${next(at)}`);
export const PERSON = resource((id) => `/empresa/pessoas/${id}`);
/** `until` muda a cada envio: o endereço de antes nunca aparece no lugar do novo. */
const INVITE = resource((id, until) => `/empresa/gestores/${id}/convite?ate=${encodeURIComponent(until ?? "")}`);
/** Só o caminho: a tela põe o endereço do site na frente. Vazio enquanto não chega, e no convite de antes, que só reenviando mostra outro. */
export const inviteOf = (id, until) => { const link = INVITE.now(id, until)?.link; return link ? link.slice(link.indexOf("/convite")) : ""; };
const MOST = 50; // páginas

const WHOLE = [page("missoes"), page("nova"), page("faturas"), page("conta"), page("documentos")];
/** O extrato é de quem cuida do dinheiro: para os outros a API recusaria. */
const money = () => { const s = settingsNow(AREA), me = s?.gestores?.find((g) => g.id === s.quem); return ["dono", "financeiro"].includes(me?.papel); };
const extra = (R, had) => { const have = new Set(had.map((x) => x.id)); return pagesOf(R, MOST).filter((x) => !have.has(x.id)); };
export function complete(s) {
  const at = here();
  if (!/^\/empresa(?!\/(entrar|cadastro|baixar)(\/|$))(\/|$)/.test(at)) return s; // no cadastro a loja ainda não existe, e a API recusaria
  const early = extra(NEXT, s.missions), missions = [...s.missions, ...early, ...(WHOLE.includes(at) ? extra(OLD, [...s.missions, ...early]) : [])];
  const me = s.settings.gestores?.find((g) => g?.id === s.settings.quem), moves = at === page("faturas") && ["dono", "financeiro"].includes(me?.papel) ? [...s.company.moves, ...extra(MOVES, s.company.moves)] : s.company.moves;
  return { ...s, missions, company: { ...s.company, moves } };
}

export const REVIEWS = () => pagesOf(NOTES, MOST);
const NOBODY = { rating: 0, done: 0, here: 0, trainings: [], presence: null, reviews: [] };
/** Em Publicar, a tela conta quantas pessoas atendem: vale a lista, e não um pedido por pessoa. */
export const personOf = (R) => (id, name) => ({ id, name, ...NOBODY, ...(here() === page("nova") ? pagesOf(CAME, MOST).find((p) => p.id === id) : R.now(id)) });

const own = (R) => () => (money() ? { state: () => R.state("") } : { state: () => ({ loading: false }) });
const both = [firstPage(NEXT), firstPage(OLD)];
export const longScreens = { "/empresa": [firstPage(NEXT)], [page("missoes")]: both, [page("nova")]: [...both, firstPage(CAME)], [page("faturas")]: [...both, own(MOVES)], [page("conta")]: [...both, firstPage(NOTES)], [page("documentos")]: both };
