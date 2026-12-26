/**
 * O rascunho do cadastro com a API, com as mesmas funções do da demonstração (services/onboarding.js).
 * O que a pessoa digita fica aqui até "Continuar", que manda a etapa. O que vem da API nunca apaga o que ela ainda não mandou.
 */
import { api } from "@/lib/api";
import { addScreen, refresh } from "@/services/live/base";
import { sendTo } from "@/services/live/enviar";

const PATH = { autonomo: /^\/(autonomo\/)?cadastro\/?$/, empresa: /^\/(empresa\/cadastro|cadastro\/empresa)\/?$/ };
/** O que PATCH /cadastro aceita. O resto do rascunho é só da tela. */
const ADDRESS = ["cep", "rua", "numero", "complemento", "bairro", "cidade", "uf", "cepVisto", "cepLido"];
const SENT = {
  autonomo: ["nome", "nascimento", "celular", "mae", "semMae", "contatoNome", "contatoTelefone", ...ADDRESS, "documento", "funcoes", "distancia", "dias", "transporte", "experiencias", "pixTipo", "pixChave", "pixCelular", "pixEmail"],
  empresa: ["nome", "segmento", "telefone", "razao", "atividade", "respNome", "respCpf", "respCelular", "vinculo", "unidade", "chegada", ...ADDRESS, "gestores", "emailFatura", "pagamento", "limite", "pedido"],
};
const CLOSED = ["analise", "aprovado", "concluido"];
const paper = (x) => ({ id: x.id, name: x.nome, hint: x.ajuda || "", text: x.texto || x.ajuda || "", photo: !!x.soFoto, exigido: !!x.exigido, ligado: true, icon: "doc", do: (x.papeis ?? []).filter((p) => !p.startsWith("doc:")) });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function makeLiveDraft(area, empty) {
  const KEY = `ponto.cadastro.${area}.aqui`, subs = new Set();
  let server; // undefined: ainda não veio; null: esta conta não tem cadastro
  let mine, state; // o que a pessoa mudou e ainda não mandou
  const OWNER = "de"; // de quem é o que está aqui: outra conta na mesma aba não pega o rascunho desta
  const there = () => typeof window !== "undefined" && PATH[area].test(window.location.pathname);
  const local = () => { if (mine === undefined) try { mine = JSON.parse(sessionStorage.getItem(KEY)); } catch { mine = null; } return mine; };
  /** Campo nulo ou faltando na resposta vale o vazio; nas chaves Pix e no e-mail do financeiro, nulo quer dizer "o do cadastro". */
  const whole = (d) => Object.fromEntries(Object.entries({ ...empty, ...d }).map(([k, v]) => [k, v === null && empty[k] !== undefined ? empty[k] : v]));
  function draw() {
    const at = there();
    state = at && server === undefined ? { ...empty, status: "carregando" }
      : at && !server ? null
      : at ? { ...whole(server), ...(server.documentos && { pedidos: server.documentos.map(paper) }), ...local() }
      : local() ? { ...empty, ...local() } : null;
    if (state) { const { [OWNER]: _, primeiro, ...seen } = state; state = seen; }
    subs.forEach((fn) => fn());
  }
  function keep(next) {
    const some = next && Object.keys(next).some((k) => k !== OWNER);
    mine = some ? { ...next, ...(server?.email && { [OWNER]: server.email }) } : null;
    // O CPF nunca fica no aparelho.
    try { if (mine) { const { respCpf, cpf, ...kept } = mine; sessionStorage.setItem(KEY, JSON.stringify(kept)); } else sessionStorage.removeItem(KEY); } catch {}
    draw();
  }
  /** A resposta nova entra, e sai daqui o que ela já tem. */
  function took(d, sent = {}) {
    server = d;
    const left = Object.fromEntries(Object.entries(local() ?? {}).filter(([k, v]) => !(k in sent && same(v, sent[k])) ));
    keep(CLOSED.includes(d.status) ? null : left);
  }
  const call = (method, path = "", body) => api(method, `/cadastro${path}`, body, { area });
  async function sendMine(extra = {}) {
    const body = { ...Object.fromEntries(Object.entries({ ...local(), ...extra }).filter(([k, v]) => SENT[area].includes(k) && !(k === "respCpf" && v?.includes("•")))), ...(extra.max !== undefined && { max: extra.max }) };
    if (Object.keys(body).length) took(await call("PATCH", "", body), body);
  }
  addScreen(PATH[area], async () => {
    const d = await call("GET");
    // O que a pessoa pôs ao criar a conta, e a Receita respondeu, vira a primeira versão do rascunho.
    const first = local()?.primeiro;
    if (local()?.[OWNER] && local()[OWNER] !== d.email) mine = null;
    if (first) mine = d.status === "dados" && !d.max && first.email === d.email ? Object.fromEntries(Object.entries(first).filter(([k, v]) => SENT[area].includes(k) && v && !d[k])) : null;
    took(d);
  }, (e) => {
    if (e.status !== 401 && e.status !== 404) return false;
    if (e.status === 401 && server) { window.dispatchEvent(new Event("sessao")); return true; }
    server = null; draw(); return true; // sem sessão ou sem cadastro: a tela volta para a entrada
  });
  return {
    get: () => { if (state === undefined) draw(); return state; },
    save: (patch) => keep(there() ? { ...local(), ...patch } : { ...local(), ...patch, primeiro: { ...local()?.primeiro, ...patch } }),
    subscribe: (fn) => { subs.add(fn); return () => subs.delete(fn); },
    start: (data) => { mine = null; keep({ ...data, status: "email", primeiro: data }); },
    clear: () => { server = undefined; keep(null); },
    /** Dentro das áreas quem decide é a API: conta sem cadastro pronto não abre a base. */
    isPending: () => false,
    saveStep: async ({ max, revisto, ...patch }) => { await sendMine({ ...patch, ...(max !== undefined && { max }) }); if (revisto) keep({ ...local(), revisto }); },
    sendFile: async (papel, photo) => { await sendTo(area, ["POST", "/cadastro/arquivos", { papel }], photo); took(await call("GET")); },
    submit: async () => { await sendMine(); took(await call("POST", "/enviar")); },
    review: async (on) => { took(await call(on ? "POST" : "DELETE", "/revisao")); },
    enter: async () => { await call("POST", "/entrar"); },
    refresh: () => refresh(area),
  };
}
