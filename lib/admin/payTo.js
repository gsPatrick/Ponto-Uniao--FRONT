/** Os dados para receber as recargas: para onde a empresa paga. A chave Pix nunca aparece inteira no histórico. */
import { digits, isCnpj, isCpf, isEmail, isMobile, isRandomKey, maskCnpj, maskCpf, maskPhone, plainCnpj } from "@/lib/validate";

export const PAY_FIELDS = [["tipo", "Tipo da chave"], ["chave", "Chave Pix"], ["titular", "Nome de quem recebe"], ["banco", "Banco"], ["instrucao", "Recado para a empresa"]];
/** Cada tipo com o próprio campo. Os mesmos nomes da API (src/utils/pix.js). bare: como a chave é copiada para o banco. */
export const KEY_TYPE = {
  cnpj: { name: "CNPJ", label: "CNPJ da chave", ok: isCnpj, format: maskCnpj, bare: plainCnpj, input: { maxLength: 18, autoCapitalize: "characters" }, wrong: "Confira o CNPJ: são 14 números." },
  cpf: { name: "CPF", label: "CPF da chave", ok: isCpf, format: maskCpf, bare: digits, input: { maxLength: 14, inputMode: "numeric" }, wrong: "Confira o CPF: são 11 números." },
  celular: { name: "Celular", label: "Celular da chave", ok: isMobile, format: maskPhone, bare: digits, input: { maxLength: 15, inputMode: "tel" }, wrong: "Confira o celular: DDD e 9 números." },
  email: { name: "E-mail", label: "E-mail da chave", ok: isEmail, input: { maxLength: 80, type: "email", inputMode: "email", autoCapitalize: "none" }, wrong: "Confira o e-mail. Exemplo: nome@email.com" },
  aleatoria: { name: "Chave aleatória", label: "Chave aleatória", ok: isRandomKey, input: { maxLength: 60, autoCapitalize: "none" }, hint: "Copie do aplicativo do seu banco e cole aqui.", wrong: "A chave tem 32 letras e números, com traços." },
};
export const KEY_TYPES = Object.entries(KEY_TYPE).map(([id, t]) => [id, t.name]);
/** Chave guardada antes de existir o tipo. */
export const typeOfKey = (v = "") => (!v ? "" : ["email", "aleatoria", "cnpj", "cpf", "celular"].find((t) => KEY_TYPE[t].ok(v)) ?? "");
export const bareKey = ({ tipo, chave = "" }) => (KEY_TYPE[tipo || typeOfKey(chave)]?.bare ?? ((v) => v.trim()))(chave);
/** Só o que está errado. Vazio não é erro aqui: quem exige é payLacks. */
export const payProblem = ({ tipo, chave = "" } = {}) => (tipo && chave && KEY_TYPE[tipo] && !KEY_TYPE[tipo].ok(chave) ? KEY_TYPE[tipo].wrong : "");
/** O que falta para a empresa saber onde pagar, campo a campo. */
export function payLacks(v) {
  const tipo = v.tipo || typeOfKey(v.chave), empty = (x) => !String(x ?? "").trim();
  return {
    ...(!tipo && { tipo: "Escolha o tipo da chave." }), ...(tipo && (empty(v.chave) ? { chave: `Preencha a chave: ${KEY_TYPE[tipo].name}.` } : payProblem({ ...v, tipo }) && { chave: payProblem({ ...v, tipo }) })),
    ...(String(v.titular ?? "").trim().length < 3 && { titular: "Escreva o nome de quem recebe." }), ...(empty(v.banco) && { banco: "Escolha o banco." }),
  };
}
/** Só atalhos para não escrever. Qualquer outro entra em "Outro banco". */
export const BANKS = ["Banco do Brasil", "Banrisul", "Bradesco", "BTG Pactual", "C6 Bank", "Caixa", "Cora", "Efí", "Inter", "Itaú", "Mercado Pago", "Neon", "Nubank", "PagBank", "PicPay", "Santander", "Sicoob", "Sicredi", "Stone"];
export const hideKey = (v) => (!v ? "Vazio" : v.includes("•") ? v : v.includes("@") ? v.replace(/^(.{2}).*(@.*)$/, "$1•••$2") : `•••${v.slice(-4)}`);
const say = (k, v) => (k === "chave" ? hideKey(v) : (k === "tipo" ? KEY_TYPE[v]?.name : v) || "Vazio");
export const sayPayTo = (a, b) => PAY_FIELDS.filter(([k]) => (a[k] || "") !== (b[k] || "")).map(([k, name]) => ({ id: `PAY_TO.${k}`, name, from: say(k, a[k]), to: say(k, b[k]) }));
