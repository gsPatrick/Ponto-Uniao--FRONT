/** A chave Pix que a equipe digita, com a mesma conferência de quando a própria pessoa troca. */
import { isCpf, isEmail, isMobile, isRandomKey, maskCpf, maskPhone } from "@/lib/validate";

export const KEY_TYPES = [["cpf", "CPF"], ["celular", "Celular"], ["email", "E-mail"], ["aleatoria", "Chave aleatória"]];
export const KEY_FIELD = {
  cpf: { label: "CPF da pessoa", ok: isCpf, format: maskCpf, maxLength: 14, inputMode: "numeric", hint: "Precisa ser o CPF desta conta.", error: "Digite o CPF completo." },
  celular: { label: "Celular da chave", ok: isMobile, format: maskPhone, maxLength: 15, inputMode: "tel", error: "Digite o DDD e o número." },
  email: { label: "E-mail da chave", ok: isEmail, format: (v) => v, maxLength: 80, inputMode: "email", error: "Falta algo no e-mail. Exemplo: nome@email.com" },
  aleatoria: { label: "Chave aleatória", ok: isRandomKey, format: (v) => v, maxLength: 80, error: "A chave tem 32 letras e números, com traços." },
};
/** O CPF da conta aparece com as pontas escondidas: compara só o meio. */
export const isOwnCpf = (typed, masked) => maskCpf(typed).slice(4, 11) === masked.slice(4, 11);
