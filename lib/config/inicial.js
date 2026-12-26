import { AJUDA } from "./ajuda.js";
import { APOIO } from "./apoio.js";
import { AVISOS } from "./avisos.js";
import COMUNIDADE from "./comunidade.js";
import { LISTAS } from "./listas.js";
import DOCUMENTOS from "./documentos.js";

/**
 * Contatos, empresa dona, encarregado, busca e emergência: os valores iniciais, no formato de GET /v1/config.
 * Iguais aos da API (src/config/conteudo/contatos.js e ajuda.js). Vazio é "" ou [], nunca null: a tela esconde o que está vazio.
 * As telas não leem daqui: use services/config.js, lib/contact.js ou lib/emergency.js.
 */
const INICIAL = {
  versao: "",
  contatos: { whatsapp: "", whatsappMensagem: "Oi! Preciso de ajuda com o Ponto União.", telefone: "", email: "", horario: "", endereco: "", redes: [] },
  empresa: { razao: "", cnpj: "", endereco: "", rodape: "Quem trabalha pelo Ponto União atua por conta própria.", papel: "Este documento não é nota fiscal.", nomeDaTaxa: "Taxa do Ponto União" },
  papeis: {
    fatura: { titulo: "Fatura de {mes}", observacao: "" }, comprovante: { titulo: "Comprovante de pagamento", observacao: "" }, gastos: { titulo: "Gastos do mês", observacao: "" },
    extrato: { titulo: "Extrato de repasses", observacao: "" }, informe: { titulo: "Informe de {ano}", observacao: "" }, pix: { titulo: "Comprovante de Pix", observacao: "" }, aceite: { titulo: "Comprovante de aceite", observacao: "" },
  },
  privacidade: { encarregado: "", email: "" },
  textos: {}, // só o que a equipe trocou nos termos e nas dúvidas
  legal: { minuta: true },
  comunidade: COMUNIDADE,
  apoio: APOIO, // cursos, dicas e seguro
  documentos: DOCUMENTOS,
  ...LISTAS,
  ...AJUDA,
  avisos: AVISOS,
  suporte: { ...AJUDA.suporte, emergencia: [
    { id: "samu", name: "SAMU", text: "Acidente ou mal-estar.", number: "192" },
    { id: "bombeiros", name: "Bombeiros", text: "Fogo ou resgate.", number: "193" },
    { id: "policia", name: "Polícia", text: "Ameaça ou violência.", number: "190" },
  ] },
};
export default INICIAL;
