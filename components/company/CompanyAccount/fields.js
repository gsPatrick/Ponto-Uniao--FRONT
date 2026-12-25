/** Campos da Conta da empresa, no mesmo formato das configurações. */
import { isEmail } from "@/lib/validate";

const digits = (v) => v.replace(/\D/g, "").length;
const PHONE = { input: "tel", need: true, check: (v) => digits(v) === 10 || digits(v) === 11, error: "Use o DDD e o número. Exemplo: (11) 3000-0000" };
const MAIL = { input: "email", need: true, check: isEmail, error: "Falta algo no e-mail. Exemplo: nome@empresa.com" };

export const ABOUT = [
    { title: "Cadastro", items: [
      { t: "field", id: "nome", name: "Nome da empresa", text: "Aparece para quem vê suas missões.", need: true, max: 40 },
      { t: "setting", id: "razao", name: "Razão social", text: "Vem da Receita." },
      { t: "setting", id: "cnpj", name: "CNPJ", text: "Para mudar, fale com o suporte." },
      { t: "choice", id: "segmento", name: "Tipo de negócio", options: [["mercado", "Mercado"], ["atacado", "Atacado"], ["padaria", "Padaria"], ["farmacia", "Farmácia"], ["loja", "Loja"], ["outro", "Outro"]] },
    ] },
    { title: "Contato e apresentação", items: [
      { t: "field", id: "telefone", name: "Telefone", ...PHONE },
      { t: "field", id: "email", name: "E-mail da conta", ...MAIL },
      { t: "field", id: "sobre", name: "Sobre a empresa", text: "Uma frase para quem nunca trabalhou aí.", max: 160, min: 10, error: "Escreva pelo menos 10 letras." },
    ] },
];
const BILLS = { title: "Fatura", items: [
      { t: "field", id: "emailFatura", name: "E-mail da fatura", ...MAIL },
      { t: "choice", id: "pagamento", name: "Forma de pagamento", options: [["boleto", "Boleto"], ["pix", "Pix"]] },
      { t: "field", id: "pedido", name: "Número do pedido", text: "Sai impresso na fatura, se a sua empresa usa.", max: 30 },
      { t: "switch", id: "separar", name: "Uma fatura por unidade", text: "Em vez de uma só para a empresa." },
    ] };
const FINANCE = { t: "field", id: "emailFatura", name: "E-mail do financeiro", text: "Recebe os avisos de saldo e recarga.", ...MAIL };
/** O que vale com ou sem fatura. */
export const BILLING = [
    { title: "Horas e gasto", items: [
      { t: "choice", id: "limite", name: "Limite por mês", text: "Aparece no Início, somando as unidades.", options: [["0", "Sem limite"], ["1000", "R$ 1.000"], ["2000", "R$ 2.000"], ["5000", "R$ 5.000"], ["10000", "R$ 10.000"], ["20000", "R$ 20.000"]] },
      { t: "choice", id: "autoHoras", name: "Confirmar horas sozinho", text: "Se ninguém conferir nesse prazo.", options: [["nunca", "Nunca"], ["24", "Em 24 horas"], ["48", "Em 48 horas"], ["72", "Em 72 horas"]] },
      { t: "action", id: "gastos", name: "Gastos por missão", text: "Horas e valores de cada pessoa, em planilha.", label: "Baixar" },
    ] },
];
/** on: a fatura está ligada agora. Desligada, sobram o e-mail do financeiro e os limites. */
export const billingFields = (on) => (on ? [BILLS, ...BILLING] : BILLING.map((g) => ({ ...g, items: [FINANCE, ...g.items] })));
