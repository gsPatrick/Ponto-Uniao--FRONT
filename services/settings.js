/**
 * Configurações da pessoa, lidas por todas as telas no mesmo lugar. Na demonstração, ficam neste aparelho.
 * Com a API, vêm da base da área, e cada campo salvo vai para o endereço dele: services/live/ajustes.js.
 */
import { LIVE } from "@/lib/api";
import { VERSAO } from "@/lib/regras-texto/textos/meta"; // a conta de exemplo já aceitou o texto de agora
import { restoreLive, saveLive } from "@/services/live/ajustes";
import { sampled } from "@/services/sample";
import { nameNow, onBase, settingsNow } from "@/services/live/base";
import { fit } from "@/services/live/vazio";
import { onConfig } from "@/services/config";
import { onRules } from "@/services/rules";

const KEY = "ajustes";
/** Pessoa de exemplo. As telas mostram este nome quando a pessoa não escolheu um apelido. */
export let PERSON = LIVE ? "" : "Marina Alves"; // com a API, o nome de quem entrou, posto por makeLive
export const DEFAULTS = {
  // Dados pessoais
  apelido: "", telefone: "(11) 90000-0000", email: "marina@exemplo.com", endereco: "Rua Exemplo, 100, Centro", enderecoPartes: {}, cep: "", // sem o CEP, as missões ficam sem distância
  contatoNome: "", contatoTelefone: "",
  // foto é o recorte pronto; fotoBase { src, w, h } e fotoCorte permitem ajustar depois.
  foto: "", fotoBase: null, fotoCorte: null,
  // Segurança
  duasEtapas: false, novoAcesso: true, biometria: false, outroAparelho: true, // os dois últimos vêm do servidor: a tela só lê
  // Recebimento
  pix: "marina@exemplo.com", pixTipo: "email", ocultar: false, comprovante: true,
  // Missões. Lista vazia quer dizer "todas".
  distancia: "todas", minimo: "0", funcoes: [], dias: [], periodos: [], liberadas: false,
  meta: 300, salvas: [],
  // Perfil. bloqueados são dias sem trabalhar; documentos guarda só a situação, nunca o arquivo; trocados, o dia em que um aprovado foi trocado. recusados, o motivo de uma troca que não serviu: o aprovado de antes voltou a valer. Com a API, os três vêm dela.
  bio: "", experiencias: [], transporte: "", bloqueados: [], notasContestadas: [], documentos: {}, trocados: {}, recusados: {},
  // Ganhos. gastos: { id, tipo, valor, data, nota }; contestados: { id, itens, motivo, texto, data }.
  gastos: [], reserva: "0", contestados: [],
  // Avisos. lidos guarda os que a pessoa já viu.
  lidos: [],
  perto: true, lembrete: true, pagamentos: true, comunidade: true, novidades: false,
  canalApp: true, canalCelular: false, pushDepois: 0, vibrar: true, numero: true, canalEmail: true, canalWhats: false, silencio: false, silencioDe: "22", silencioAte: "7", antes: "3",
  // Privacidade
  localizacao: "uso", fotoLojas: true, melhorar: false, economia: false,
  // Ajuda. guia: o primeiro acesso, em components/app/Guide
  guia: "",
  verificacao: false, // a equipe confere algo da conta: não dá para reservar. Vem do servidor.
  // Conta: "ativa" ou "desativada". docPedido: { doc, motivo, ate } quando falta um documento. aceite: versão dos termos aceita.
  conta: "ativa", contaMotivo: "", docPedido: null, aceite: VERSAO, aceites: [],
  // termos: { versao, mudancas } que o servidor pede agora; vazio, valem os do aplicativo. impedida: demonstração de quem não pode excluir a conta. appMinimo: versão mais antiga que ainda funciona.
  termos: null, impedida: false, appMinimo: "",
  // aviseMe: ids de missões lotadas; lojasBloqueadas: nomes; lojasEscondidas: as mesmas, com { id, nome }; camiseta: { tamanho, estado, em }; camisetaEm: o dia em que a equipe marcou que a pessoa recebeu, ou vazio; carteira: { situacao, funcoes, aceitas, motivo, enviada, ate, liberadas, voltou, suporte }; turmas: ver lib/classes.js, null são os exemplos; verificacao: a conta não reserva até a equipe terminar; mural e vida: o que a pessoa marcou.
  aviseMe: [], lojasBloqueadas: [], lojasEscondidas: [], camiseta: null, camisetaPix: null, camisetaEm: "2026-01-12", carteira: null, turmas: null, turmasCaso: "", mural: {}, vida: {},
  nota: 0, notaTexto: "", chamados: [], pedidos: [], // pedidos sobre os dados: { id, tipo, texto, data }; chamados: { id, tipo, assunto, texto, onde, data }
};

/** Proteção da conta: "Restaurar" não desliga as duas etapas nem traz de volta um aparelho que saiu. */
const SAFE = ["duasEtapas", "biometria", "outroAparelho"];
/** Dados da pessoa: "Restaurar" não mexe neles. */
const MINE = [...SAFE, "guia", "verificacao", "camisetaEm", "camisetaPix", "apelido", "telefone", "email", "endereco", "enderecoPartes", "cep", "pixTipo", "contatoNome", "contatoTelefone", "foto", "fotoBase", "fotoCorte", "pix", "meta", "lidos", "salvas", "gastos", "reserva", "contestados", "bio", "experiencias", "transporte", "bloqueados", "notasContestadas", "documentos", "trocados", "recusados", "chamados", "pedidos", "conta", "contaMotivo", "docPedido", "aceite", "aceites", "termos", "impedida", "appMinimo", "aviseMe", "lojasBloqueadas", "lojasEscondidas", "camiseta", "carteira", "turmas", "turmasCaso", "mural", "vida"];

/** Empresa de exemplo. O CNPJ é o modelo oficial do formato com letras; não é de ninguém. */
const COMPANY = {
  nome: "Mercado Modelo", razao: "Mercado Modelo Exemplo Ltda.", cnpj: "12.ABC.345/01DE-35", telefone: "(11) 3000-0000", email: "contato@exemplo.com", segmento: "mercado", sobre: "",
  foto: "", fotoBase: null, fotoCorte: null,
  // unidades: { id, nome, cep, endereco, chegada }; as missões guardam o id. gestores: { id, nome, email, papel, unidade }; unidade vazia vale por todas.
  unidades: [{ id: "Centro", nome: "Centro", cep: "", endereco: "Rua Exemplo, 100, Centro", chegada: "Entrada de serviço, pela lateral." }, { id: "Vila Nova", nome: "Vila Nova", cep: "", endereco: "Avenida Exemplo, 500, Vila Nova", chegada: "" }],
  gestores: [
    { id: "g1", nome: "Sônia Prates", email: "sonia@exemplo.com", papel: "dono", unidade: "" },
    { id: "g2", nome: "Rui Tavares", email: "rui@exemplo.com", papel: "gerente", unidade: "Vila Nova" },
  ],
  duasEtapas: false, novoAcesso: true, biometria: false, outroAparelho: true,
  // Cobrança
  emailFatura: "financeiro@exemplo.com", pagamento: "boleto", pedido: "", limite: "2000", separar: false, autoHoras: "nunca", contestadas: [], // { id, bill, item, motivo, texto, data, situacao, resposta, credito }; situacao: analise, aceita ou negada
  // Avisos
  lidos: [], vagas: true, chegadas: true, horas: true, faturas: true,
  canalApp: true, canalCelular: false, pushDepois: 0, vibrar: true, numero: true, canalEmail: true, canalWhats: false, silencio: false, silencioDe: "22", silencioAte: "7",
  // Privacidade
  melhorar: false, economia: false,
  nota: 0, notaTexto: "", chamados: [], novidades: false, documentos: {}, trocados: {}, recusados: {}, pedidos: [],
  // modelos de missão: { id, roleId, unit, start, hours, seats, notes, contact }
  modelos: [],
  // quem: o gestor que está usando a conta. modo: "fatura" ou "saldo". conta: "ativa", "bloqueada" ou "desativada". contaOrigem: quem bloqueou, "divida" ou "equipe". bloqueadoEm: a hora do bloqueio, que escolhe o texto. bloqueioGuardado: o bloqueio que volta quando a desativada for reativada.
  quem: "g1", modo: "fatura", conta: "ativa", contaMotivo: "", contaOrigem: "", bloqueadoEm: "", bloqueioGuardado: null, docPedido: null, aceite: VERSAO, aceites: [],
  verificacao: false, // a equipe confere um documento: não dá para publicar. Vem do servidor.
  semProcuracao: null, // { estado, texto }: quem usa a conta tem procuração, e ela não vale agora. Vem do servidor.
  encerramentoPedidoEm: "", // dia e hora do pedido para encerrar a empresa; vazio, não há pedido
  termos: null, impedida: false, appMinimo: "",
  guia: "", desde: "", procuracao: false, enviados: null, // dia da aprovação; se quem abriu a conta enviou procuração; os documentos que mandou no cadastro
};
const COMPANY_DATA = [...SAFE, "guia", "nome", "razao", "cnpj", "telefone", "email", "segmento", "sobre", "foto", "fotoBase", "fotoCorte", "unidades", "gestores", "emailFatura", "pedido", "lidos", "chamados", "documentos", "trocados", "recusados", "pedidos", "modelos", "contestadas", "desde", "procuracao", "enviados", "quem", "modo", "conta", "contaMotivo", "contaOrigem", "bloqueadoEm", "bloqueioGuardado", "verificacao", "semProcuracao", "docPedido", "aceite", "aceites", "termos", "impedida", "appMinimo", "encerramentoPedidoEm"];

/** Admin de exemplo. As regras do negócio não ficam aqui: só a pessoa e como o aplicativo se comporta para ela. */
const ADMIN = {
  nome: "Davi Moraes", email: "admin@exemplo.com", foto: "", fotoBase: null, fotoCorte: null,
  // Segurança. A conta de admin sempre entra com código: não há como desligar.
  duasEtapas: true, novoAcesso: true, biometria: false, outroAparelho: true,
  // Avisos do que chega para o admin
  lidos: [], dinheiro: true, cadastros: true, atendimento: true, operacao: true,
  canalApp: true, canalCelular: false, canalEmail: true, canalWhats: false, vibrar: true, numero: true, silencio: false, silencioDe: "22", silencioAte: "7",
  // Privacidade
  ocultar: false, economia: false, melhorar: false,
  guia: "", conferidos: [], // o primeiro acesso, em components/app/Guide; os Primeiros passos que a pessoa já olhou
  volume: "comum", // demonstração: "novo", "poucos", "comum" ou "muitos" (services/admin/home.js)
  chamados: [], pedidos: [], conta: "ativa", contaMotivo: "", docPedido: null, aceite: VERSAO, aceites: [], termos: null, impedida: false, appMinimo: "",
};
const ADMIN_DATA = [...SAFE, "guia", "conferidos", "nome", "email", "foto", "fotoBase", "fotoCorte", "lidos", "volume", "chamados", "pedidos", "conta", "contaMotivo", "docPedido", "aceite", "aceites", "termos", "impedida", "appMinimo"];

/** Um lugar de configurações neste aparelho. `mine` são os dados que "Restaurar" mantém. */
function makeStore(key, defaults, mine) {
  let state = null;
  const subs = new Set();
  const load = () => { try { return { ...defaults, ...JSON.parse(localStorage.getItem(key)) }; } catch { return defaults; } };
  const tell = () => subs.forEach((fn) => fn());
  const onStorage = (e) => { if (e.key === key) { state = load(); tell(); } };
  const get = () => (state ??= load());
  // Regra trocada no painel: a tela aberta desenha de novo, com os mesmos dados.
  for (const ligar of [onRules, onConfig]) ligar(() => { if (state) { state = { ...state }; tell(); } });
  /** Devolve false, sem mudar nada, se o aparelho não tiver espaço. */
  const save = (patch) => {
    const next = { ...get(), ...patch };
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { return false; }
    state = next;
    tell();
    return true;
  };
  return {
    defaults, get, save,
    set: (id, value) => save({ [id]: value }),
    subscribe(fn) {
      if (!subs.size) window.addEventListener("storage", onStorage);
      subs.add(fn);
      return () => { subs.delete(fn); if (!subs.size) window.removeEventListener("storage", onStorage); };
    },
    restore: () => save({ ...defaults, ...Object.fromEntries(mine.map((k) => [k, get()[k]])) }),
    clear() {
      state = defaults;
      try { localStorage.removeItem(key); } catch {}
      import("@/services/attachments").then((m) => m.sweepAttachments(0)).catch(() => {}); // os anexos das conversas vão junto
      tell();
    },
  };
}
/** O exemplo sem a pessoa do exemplo: enquanto a base não chega, ninguém vê o nome, o e-mail nem a chave de outra pessoa. */
const SAMPLE = ["telefone", "email", "endereco", "pix", "nome", "razao", "cnpj", "emailFatura", "quem"];
const LISTS = ["unidades", "gestores", "turmas"]; // turmas nulas seriam as de exemplo
const blank = (defaults) => Object.fromEntries(Object.entries(defaults).map(([k, v]) => [k, SAMPLE.includes(k) ? "" : LISTS.includes(k) ? [] : v]));
function makeLive(area, sample) {
  const defaults = blank(sample);
  let seen, state = defaults;
  const get = () => { const now = settingsNow(area); if (now !== seen) { seen = now; PERSON = nameNow(area) || PERSON; state = now ? { ...defaults, ...fit(defaults, now) } : defaults; } return state; };
  const save = (patch) => saveLive(area, patch, get());
  return {
    defaults, get, save, set: (id, value) => save({ [id]: value }),
    subscribe: (fn) => onBase(fn, area),
    restore: () => restoreLive(area),
    clear() { import("@/services/attachments").then((m) => m.sweepAttachments(0)).catch(() => {}); },
  };
}
/** No guia, o que continua sendo da pessoa: a aparência, os aceites, o papel dela e como a empresa paga. O resto é do exemplo. */
const STAY = ["tema", "menu", "barra", "texto", "contraste", "movimento", "negrito", "leitura", "foco", "semana", "guia", "aceite", "aceites", "termos", "appMinimo", "modo"];
const NAMED = { autonomo: { apelido: "Marina Alves" }, empresa: {}, admin: {} };
export const mixFor = (area) => (sample, real) => {
  const next = { ...sample, ...NAMED[area], ...Object.fromEntries(STAY.filter((k) => k in real).map((k) => [k, real[k]])) }, papel = area === "empresa" && real.gestores.find((g) => g.id === real.quem)?.papel;
  return papel ? { ...next, gestores: next.gestores.map((g) => (g.id === next.quem ? { ...g, papel, unidade: "" } : g)) } : next;
};
const store = (area, key, defaults, mine) => sampled(LIVE ? makeLive(area, defaults) : makeStore(key, defaults, mine), defaults, mixFor(area));
export const workerStore = store("autonomo", KEY, DEFAULTS, MINE);
export const companyStore = store("empresa", "ajustes.empresa", COMPANY, COMPANY_DATA);
export const adminStore = store("admin", "ajustes.admin", ADMIN, ADMIN_DATA);
export const storeOf = (area) => ({ empresa: companyStore, admin: adminStore })[area] || workerStore;

// Atalhos das telas do autônomo.
export const getSettings = workerStore.get;
export const saveSettings = workerStore.save;
export const saveSetting = workerStore.set;
