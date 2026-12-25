/** Campos e etapas do cadastro da empresa. */
import { isCpf, isEmail, isFullName, isHiddenCpf, isMobile, isName, isPhone, maskCpf, maskPhone } from "@/lib/validate";
import { BILLING } from "@/lib/rules";
import { ADDRESS } from "../Onboarding/fields";
import { makeKit } from "../Onboarding/kit";

/** Depois de recarregar, o CPF volta escondido e continua valendo. Quem mexe nele começa de novo. */
const typeCpf = (v) => maskCpf(v.includes("•") ? v.match(/^•{3}\.\d{3}\.\d{3}-•{2}(\d)$/)?.[1] || "" : v);
const MAIL_ERROR = "Falta algo no e-mail. Exemplo: nome@empresa.com";
export const kit = makeKit({
  nome: { label: "Nome da empresa", rule: isName, error: "Escreva o nome da empresa.", hint: "Aparece para quem vê suas missões.", maxLength: 40, autoComplete: "organization" },
  segmento: { rule: Boolean },
  telefone: { label: "Telefone", rule: isPhone, format: maskPhone, size: 15, inputMode: "tel", placeholder: "(11) 3000-0000", autoComplete: "tel-national", error: "Digite o DDD e o número." },
  respNome: { label: "Nome completo", rule: isFullName, maxLength: 80, error: "Escreva nome e sobrenome, como no documento.", autoComplete: "name" },
  respCpf: { label: "CPF", rule: (v) => isCpf(v) || isHiddenCpf(v), format: typeCpf, size: 14, inputMode: "numeric", placeholder: "000.000.000-00", autoComplete: "off", error: (v) => (v.length < 14 ? "Digite o CPF completo." : "Este CPF não existe. Confira os números.") },
  respCelular: { label: "Celular", rule: isMobile, format: maskPhone, size: 15, inputMode: "tel", placeholder: "(11) 90000-0000", autoComplete: "tel-national", error: "Digite o DDD e o número." },
  unidade: { label: "Nome da unidade", rule: (v) => v.trim().length > 1, placeholder: "Centro", hint: "Para diferenciar de outras que você abrir.", maxLength: 24, autoComplete: "off", error: "Escreva o nome da unidade." },
  chegada: { label: "Como chegar", rule: () => true, optional: true, placeholder: "Entrada de serviço, pela lateral", hint: "Opcional. Por onde entrar e quem procurar.", maxLength: 140, autoComplete: "off" },
  ...ADDRESS,
  // Pessoa digitada e não adicionada: a etapa avisa em vez de perder o que foi escrito.
  novoNome: { rule: (v) => !v.trim() },
  novoEmail: { rule: (v) => !v.trim() },
  emailFatura: { get label() { return BILLING ? "E-mail da fatura" : "E-mail do financeiro"; }, from: "email", rule: isEmail, type: "email", maxLength: 80, error: MAIL_ERROR, autoComplete: "off" },
  pedido: { label: "Número do pedido", rule: () => true, optional: true, hint: "Opcional. Sai impresso na fatura.", maxLength: 30, autoComplete: "off" },
});
export { MAIL_ERROR };

// A equipe troca saldo ou fatura pelo painel: o texto é lido na hora de mostrar.
export const STEPS = [
  { id: "empresa", name: "Empresa", phrase: "Que bom ter vocês aqui.", fields: ["nome", "segmento", "telefone"] },
  { id: "responsavel", name: "Responsável", phrase: "Toda loja tem alguém.", fields: ["respNome", "respCpf", "respCelular"] },
  { id: "documentos", name: "Documentos", phrase: "Papel em dia.", fields: [], files: (d) => ["contrato", "frente", "verso", ...(d.vinculo === "socio" ? [] : ["procuracao"])] },
  { id: "unidade", name: "Unidade", phrase: "É aqui que a equipe chega.", fields: ["unidade", ...Object.keys(ADDRESS), "chegada"] },
  { id: "equipe", name: "Equipe", phrase: "Ninguém cuida sozinho.", fields: ["novoNome", "novoEmail"] },
  { id: "cobranca", get name() { return BILLING ? "Cobrança" : "Pagamento"; }, get phrase() { return BILLING ? "Uma fatura por mês." : "Você paga pelas horas feitas."; }, fields: ["emailFatura", "pedido"] },
  { id: "revisao", name: "Revisão", phrase: "Só falta conferir.", fields: [] },
];
