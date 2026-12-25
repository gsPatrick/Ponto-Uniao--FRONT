/** Campos e etapas do cadastro do autônomo. */
import { makeKit } from "./kit";
import { ADULT, ageOf, EMAIL_MAX, isCep, isEmail, isFullName, isMobile, isRandomKey, isUf, maskCep, maskDate, maskPhone } from "@/lib/validate";

const filled = (v) => v.trim().length > 0;
/** O endereço é igual para a pessoa e para a unidade da empresa. */
export const ADDRESS = {
  cep: { label: "CEP", rule: (v, d) => isCep(v) && d.cepVisto === v, format: maskCep, size: 9, inputMode: "numeric", placeholder: "00000-000", autoComplete: "postal-code", error: "O CEP tem 8 números." },
  rua: { label: "Rua", rule: filled, maxLength: 120, error: "Escreva o nome da rua.", autoComplete: "address-line1" },
  numero: { label: "Número", rule: filled, maxLength: 12, error: "Sem número? Escreva SN.", autoComplete: "off" },
  complemento: { label: "Complemento", rule: () => true, optional: true, maxLength: 60, hint: "Opcional", autoComplete: "address-line2" },
  bairro: { label: "Bairro", rule: filled, maxLength: 80, error: "Escreva o bairro.", autoComplete: "address-level3" },
  cidade: { label: "Cidade", rule: filled, maxLength: 80, error: "Escreva a cidade.", autoComplete: "address-level2" },
  uf: { label: "Estado", rule: isUf, format: (v) => v.replace(/[^a-z]/gi, "").slice(0, 2).toUpperCase(), size: 2, placeholder: "SP", autoComplete: "address-level1", error: "Use a sigla." },
};
const FIELDS = {
  nome: { label: "Nome completo", rule: isFullName, maxLength: 80, error: "Escreva nome e sobrenome, como no documento.", autoComplete: "name" },
  nascimento: { label: "Data de nascimento", rule: (v) => ageOf(v) >= ADULT, format: maskDate, size: 10, inputMode: "numeric", placeholder: "dd/mm/aaaa", autoComplete: "bday",
    error: (v) => (ageOf(v) < ADULT ? `É preciso ter ${ADULT} anos ou mais.` : "Digite uma data que existe.") },
  celular: { label: "Celular", rule: isMobile, format: maskPhone, size: 15, inputMode: "tel", placeholder: "(11) 90000-0000", autoComplete: "tel-national", error: "Digite o DDD e o número." },
  mae: { label: "Nome da mãe", rule: (v, d) => d.semMae || isFullName(v), maxLength: 80, error: "Escreva como está no documento.", autoComplete: "off" },
  contatoNome: { label: "Nome", rule: (v, d) => filled(v) || !d.contatoTelefone, optional: true, maxLength: 50, error: "De quem é este telefone?", autoComplete: "off" },
  contatoTelefone: { label: "Celular da pessoa", rule: (v, d) => (v ? isMobile(v) : !d.contatoNome.trim()), format: maskPhone, optional: true, inputMode: "tel", error: "Digite o DDD e o número.", autoComplete: "off" },
  ...ADDRESS,
  pixCelular: { label: "Celular da chave", from: "celular", rule: (v, d) => d.pixTipo !== "celular" || isMobile(v), format: maskPhone, size: 15, inputMode: "tel", error: "Digite o DDD e o número.", autoComplete: "off" },
  pixEmail: { label: "E-mail da chave", from: "email", rule: (v, d) => d.pixTipo !== "email" || isEmail(v), type: "email", maxLength: EMAIL_MAX, error: "Falta algo no e-mail. Exemplo: nome@email.com", autoComplete: "off" },
  pixChave: { label: "Chave aleatória", rule: (v, d) => d.pixTipo !== "aleatoria" || isRandomKey(v), maxLength: 60, error: "A chave tem 32 letras e números, com traços.", autoComplete: "off" },
};
export const kit = makeKit(FIELDS);
const { valueOf } = kit;
export const PIX = [["cpf", "CPF"], ["celular", "Celular"], ["email", "E-mail"], ["aleatoria", "Chave aleatória"]];
export const pixOf = (d) => ({ cpf: d.cpf, celular: valueOf("pixCelular", d), email: valueOf("pixEmail", d), aleatoria: d.pixChave })[d.pixTipo];

export const STEPS = [
  { id: "dados", name: "Seus dados", phrase: "Prazer em te conhecer.", fields: ["nome", "nascimento", "celular", "mae", "contatoNome", "contatoTelefone"] },
  { id: "endereco", name: "Endereço", phrase: "Para achar missão perto.", fields: ["cep", "rua", "numero", "complemento", "bairro", "cidade", "uf"] },
  { id: "documento", name: "Documento", phrase: "Você é você mesmo.", fields: [], files: ["frente", "verso"] },
  { id: "selfie", name: "Selfie", phrase: "O ponto agora tem rosto.", fields: [], files: ["selfie"] },
  { id: "trabalho", name: "Trabalho", phrase: "Do seu jeito.", fields: [] },
  { id: "recebimento", name: "Recebimento", phrase: "O Pix sabe o caminho.", fields: ["pixCelular", "pixEmail", "pixChave"] },
  { id: "revisao", name: "Revisão", phrase: "Só falta conferir.", fields: [] },
];
