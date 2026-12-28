/** Os dados públicos do CNPJ da própria empresa, para preencher sozinho. Cadastro de empresa nova é outra consulta: checkCnpj, em services/auth.js. */
import { api, LIVE } from "@/lib/api";
import { maskCep } from "@/lib/validate";

const MISSING = "A Receita não tem este CNPJ. Confira os números. Se for novo, escreva os dados abaixo.";
const word = (v) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
/** O endereço em uma linha, só com o que veio. Sem rua, fica vazio: metade de um endereço não serve. */
export function addressLine(e) {
  const { rua, numero, complemento, bairro, cidade, uf, cep } = Object.fromEntries(["rua", "numero", "complemento", "bairro", "cidade", "uf", "cep"].map((k) => [k, word(e?.[k])]));
  return rua ? [rua, numero, complemento, bairro, cidade, uf, cep && `CEP ${maskCep(cep)}`].filter(Boolean).join(", ") : "";
}
/** O que a tela usa da resposta. Só entra o que veio: campo vazio não apaga o que a pessoa escreveu. */
export function readCompany(r) {
  const razao = word(r?.razao), endereco = addressLine(r?.endereco);
  return { found: !!razao, fill: { ...(razao && { razao }), ...(endereco && { endereco }) }, closed: razao && r.ativa === false ? word(r.situacao) || "inativa" : "" };
}
async function ask(cnpj) {
  if (LIVE) return api("GET", `/cnpj/${cnpj}`);
  const res = await fetch(`/api/cnpj/${cnpj}`);
  if (!res.ok) throw Object.assign(new Error(), { status: res.status });
  return res.json();
}
/** { found, fill, closed, problem }. Nunca lança: sem a consulta, a pessoa escreve. */
export async function companyByCnpj(cnpj) {
  try { return { ...readCompany(await ask(cnpj)), problem: "" }; } catch (e) { return { found: false, fill: {}, closed: "", problem: e.status === 404 ? MISSING : "" }; }
}
