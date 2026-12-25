/** Dados pessoais, no mesmo formato das configurações. */
import { isEmail, isMobile } from "@/lib/validate";

const digits = (v) => v.replace(/\D/g, "").length;
const isPhone = (v) => digits(v) === 10 || digits(v) === 11;
const PHONE = { input: "tel", check: isPhone, error: "Use o DDD e o número. Exemplo: (11) 90000-0000" };

/** name: o nome do documento, que só a equipe muda. */
const personal = (name) => [
    { title: "Sobre você", items: [
      { t: "info", id: "nome", name: "Nome completo", text: "Vem do seu documento.", value: name },
      { t: "field", id: "apelido", name: "Como quer ser chamado", text: "Aparece no início e para as lojas.", max: 30 },
    ] },
    { title: "Contato", items: [
      { t: "field", id: "telefone", name: "Celular", input: "tel", check: isMobile, error: PHONE.error },
      { t: "field", id: "email", name: "E-mail", input: "email", check: isEmail, error: "Falta algo no e-mail. Exemplo: nome@email.com" },
      { t: "field", id: "endereco", name: "Endereço", text: "Usado para calcular a distância das missões." },
    ] },
    { title: "Contato de emergência", items: [
      { t: "field", id: "contatoNome", name: "Nome", text: "Quem avisar se algo acontecer na missão." },
      { t: "field", id: "contatoTelefone", name: "Celular dessa pessoa", ...PHONE },
    ] },
];
export default personal;
