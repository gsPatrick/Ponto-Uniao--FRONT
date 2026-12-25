/**
 * Configurações da pessoa. Ficam neste aparelho até a API existir; depois,
 * só este arquivo muda. Todas as telas leem o mesmo lugar.
 */
const KEY = "ajustes";
/** Pessoa de exemplo, até o login ser real. */
export const PERSON = "Marina Alves";
export const DEFAULTS = {
  // Dados pessoais
  apelido: "", telefone: "(11) 90000-0000", email: "marina@exemplo.com", endereco: "Rua Exemplo, 100, Centro", cep: "", // sem o CEP, as missões ficam sem distância
  contatoNome: "", contatoTelefone: "",
  // foto é o recorte pronto; fotoBase { src, w, h } e fotoCorte permitem ajustar depois.
  foto: "", fotoBase: null, fotoCorte: null,
  // Segurança
  duasEtapas: false, biometria: false, novoAcesso: true, outroAparelho: true,
  // Recebimento
  pix: "marina@exemplo.com", pixTipo: "email", ocultar: false, comprovante: true,
  // Missões. Lista vazia quer dizer "todas".
  distancia: "todas", minimo: "0", funcoes: [], dias: [], periodos: [], liberadas: false,
  meta: 300, salvas: [],
  // Perfil. bloqueados são dias sem trabalhar; documentos guarda só a situação, nunca o arquivo.
  bio: "", experiencias: [], transporte: "", bloqueados: [], notasContestadas: [], documentos: {},
  // Ganhos. gastos: { id, tipo, valor, data, nota }; contestados: { id, itens, motivo, texto, data }.
  gastos: [], reserva: "0", contestados: [],
  // Avisos. lidos guarda os que a pessoa já viu.
  lidos: [],
  perto: true, lembrete: true, pagamentos: true, novidades: false,
  canalApp: true, canalCelular: false, pushDepois: 0, vibrar: true, numero: true, canalEmail: true, canalWhats: false, silencio: false, silencioDe: "22", silencioAte: "7", antes: "3",
  // Privacidade
  localizacao: "uso", fotoLojas: true, melhorar: false, economia: false,
  // Ajuda
  // Conta: "ativa" ou "desativada". docPedido: { doc, motivo, ate } quando falta um documento. aceite: versão dos termos aceita.
  conta: "ativa", contaMotivo: "", docPedido: null, aceite: "0.1", aceites: [],
  // termos: { versao, mudancas } que o servidor pede agora; vazio, valem os do aplicativo. impedida: demonstração de quem não pode excluir a conta. appMinimo: versão mais antiga que ainda funciona.
  termos: null, impedida: false, appMinimo: "",
  // aviseMe: ids de missões lotadas; lojasBloqueadas: nomes; lojasEscondidas: as mesmas, com { id, nome }; camiseta: { tamanho, estado, em }; mural e vida: o que a pessoa marcou.
  aviseMe: [], lojasBloqueadas: [], lojasEscondidas: [], camiseta: null, mural: {}, vida: {},
  nota: 0, notaTexto: "", chamados: [], pedidos: [], // pedidos sobre os dados: { id, tipo, texto, data }; chamados: { id, tipo, assunto, texto, onde, data }
};

/** Dados da pessoa: "Restaurar" não mexe neles. */
const MINE = ["apelido", "telefone", "email", "endereco", "cep", "pixTipo", "contatoNome", "contatoTelefone", "foto", "fotoBase", "fotoCorte", "pix", "meta", "lidos", "salvas", "gastos", "reserva", "contestados", "bio", "experiencias", "transporte", "bloqueados", "notasContestadas", "documentos", "chamados", "pedidos", "conta", "contaMotivo", "docPedido", "aceite", "aceites", "termos", "impedida", "appMinimo", "aviseMe", "lojasBloqueadas", "lojasEscondidas", "camiseta", "mural", "vida"];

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
  duasEtapas: false, biometria: false, novoAcesso: true, outroAparelho: true,
  // Cobrança
  emailFatura: "financeiro@exemplo.com", pagamento: "boleto", pedido: "", limite: "2000", separar: false, autoHoras: "nunca", contestadas: [], // { id, bill, item, motivo, texto, data, situacao, resposta, credito }; situacao: analise, aceita ou negada
  // Avisos
  lidos: [], vagas: true, chegadas: true, horas: true, faturas: true,
  canalApp: true, canalCelular: false, pushDepois: 0, vibrar: true, numero: true, canalEmail: true, canalWhats: false, silencio: false, silencioDe: "22", silencioAte: "7",
  // Privacidade
  melhorar: false, economia: false,
  nota: 0, notaTexto: "", chamados: [], novidades: false, documentos: {}, pedidos: [],
  // modelos de missão: { id, roleId, unit, start, hours, seats, notes, contact }
  modelos: [],
  // quem: o gestor que está usando a conta. modo: "fatura" ou "saldo". conta: "ativa", "bloqueada" (dívida) ou "desativada".
  quem: "g1", modo: "fatura", conta: "ativa", contaMotivo: "", docPedido: null, aceite: "0.1", aceites: [],
  encerramentoPedidoEm: "", // dia e hora do pedido para encerrar a empresa; vazio, não há pedido
  termos: null, impedida: false, appMinimo: "",
  desde: "", procuracao: false, // dia da aprovação; se quem abriu a conta enviou procuração
};
const COMPANY_DATA = ["nome", "razao", "cnpj", "telefone", "email", "segmento", "sobre", "foto", "fotoBase", "fotoCorte", "unidades", "gestores", "emailFatura", "pedido", "lidos", "chamados", "documentos", "pedidos", "modelos", "contestadas", "desde", "procuracao", "quem", "modo", "conta", "contaMotivo", "docPedido", "aceite", "aceites", "termos", "impedida", "appMinimo", "encerramentoPedidoEm"];

/** Um lugar de configurações neste aparelho. `mine` são os dados que "Restaurar" mantém. */
function makeStore(key, defaults, mine) {
  let state = null;
  const subs = new Set();
  const load = () => { try { return { ...defaults, ...JSON.parse(localStorage.getItem(key)) }; } catch { return defaults; } };
  const tell = () => subs.forEach((fn) => fn());
  const onStorage = (e) => { if (e.key === key) { state = load(); tell(); } };
  const get = () => (state ??= load());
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
      tell();
    },
  };
}
export const workerStore = makeStore(KEY, DEFAULTS, MINE);
export const companyStore = makeStore("ajustes.empresa", COMPANY, COMPANY_DATA);

// Atalhos das telas do autônomo.
export const getSettings = workerStore.get;
export const saveSettings = workerStore.save;
export const saveSetting = workerStore.set;
