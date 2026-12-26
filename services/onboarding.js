/**
 * Cadastro completo, do autônomo e da empresa.
 *
 * Na demonstração, o rascunho fica só nesta aba (sessionStorage). O CPF nunca é salvo inteiro. Dos arquivos
 * fica só o registro de que foram enviados: a imagem vive na memória da tela.
 * Com a API, o mesmo rascunho vem de GET /cadastro e continua em qualquer aparelho: services/live/cadastro.js.
 *
 * comeco: quando o rascunho nasceu; os documentos pedidos são os daquele dia.
 * status: email → dados → analise → aprovado | corrigir | recusado
 */
import { api, LIVE } from "@/lib/api";
import { makeLiveDraft } from "@/services/live/cadastro";
import { hideCpf, isCpf, isHiddenCpf } from "@/lib/validate";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SEND = 1300;
const UPLOAD = 700;
const ADDRESS = {
  cep: "", rua: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "",
  cepVisto: "", cepLido: false, // último CEP conferido; se o endereço veio dele
};
/** O que a análise devolve. itens: [{ nome, pronto }]. corrigir: arquivos e etapas; motivos: { item: texto }. arquivos: { papel: { em } }. */
const ANSWER = { itens: [], motivo: "", corrigir: [], motivos: {}, revisto: {}, revisao: false, arquivos: {}, enviadoEm: "", decididoEm: "" };
const WORKER = {
  status: "email", comeco: "", max: 0, nome: "", email: "", cpf: "",
  nascimento: "", celular: "", mae: "", semMae: false, contatoNome: "", contatoTelefone: "",
  ...ADDRESS,
  documento: "rg",
  funcoes: [], distancia: "5", dias: [], transporte: "", experiencias: [],
  pixTipo: "cpf", pixChave: "", pixCelular: null, pixEmail: null, // null: usa o do cadastro
  ...ANSWER,
};
const COMPANY = {
  status: "email", comeco: "", max: 0, email: "", cnpj: "", razao: "", atividade: "",
  nome: "", segmento: "", telefone: "",
  respNome: "", respCpf: "", respCelular: "", vinculo: "socio",
  unidade: "", chegada: "", ...ADDRESS,
  gestores: [], novoNome: "", novoEmail: "", novoPapel: "gerente",
  emailFatura: null, pagamento: "boleto", limite: "0", pedido: "",
  ...ANSWER,
};

/** secret: CPF que não vai inteiro para o navegador. Depois de recarregar, volta escondido, como na API. */
function makeDraft(key, empty, secret = []) {
  let state;
  const subs = new Set();
  const load = () => { try { const d = JSON.parse(sessionStorage.getItem(key)); return d ? { ...empty, ...d } : null; } catch { return null; } };
  const tell = () => subs.forEach((fn) => fn());
  const get = () => (state === undefined ? (state = load()) : state);
  const save = (patch) => {
    state = { ...empty, ...get(), ...patch };
    const kept = { ...state };
    secret.forEach((k) => { kept[k] = isCpf(kept[k]) || isHiddenCpf(kept[k]) ? hideCpf(kept[k]) : ""; });
    try { sessionStorage.setItem(key, JSON.stringify(kept)); } catch {}
    tell();
  };
  return {
    get, save,
    subscribe: (fn) => { subs.add(fn); return () => subs.delete(fn); },
    start: (data) => { state = null; save({ comeco: new Date().toISOString(), ...data }); },
    clear: () => { state = null; try { sessionStorage.removeItem(key); } catch {} tell(); },
    /** Quem ainda não foi aprovado termina o cadastro antes de entrar na área. */
    isPending: () => { const d = get(); return !!d && d.status !== "email"; },
    /** Guarda a etapa. */
    saveStep: async (patch) => save(patch),
    /** papel: frente, verso, selfie, contrato ou procuracao. */
    sendFile: async (papel) => { await wait(UPLOAD); save({ arquivos: { ...get().arquivos, [papel]: { papel, em: new Date().toISOString() } } }); },
    submit: async () => { await wait(SEND); save({ ...ANSWER, arquivos: get().arquivos, status: "analise", enviadoEm: new Date().toISOString() }); },
    review: async (revisao) => { await wait(UPLOAD); save({ revisao }); },
    enter: async () => {},
  };
}
export const workerDraft = LIVE ? makeLiveDraft("autonomo", WORKER) : makeDraft("ponto.cadastro", WORKER);
export const companyDraft = LIVE ? makeLiveDraft("empresa", COMPANY) : makeDraft("ponto.cadastro.empresa", COMPANY, ["respCpf"]);

/** Endereço do CEP; null se a consulta estiver fora do ar. */
export async function findCep(cep) {
  if (LIVE) {
    const r = await api("GET", `/cep/${cep.replace(/\D/g, "")}`).catch((e) => { if (e.status === 404 || e.status === 429) throw e; return null; });
    // Sem cidade e estado, os campos ficariam travados e vazios: a pessoa escreve à mão.
    return r?.cidade && r.uf ? { rua: r.rua || "", bairro: r.bairro || "", cidade: r.cidade, uf: r.uf } : null;
  }
  let res;
  try { res = await fetch(`/api/cep/${cep.replace(/\D/g, "")}`); } catch { return null; }
  if (res.status === 404) throw new Error("Este CEP não existe. Confira os números.");
  return res.ok ? res.json() : null;
}
