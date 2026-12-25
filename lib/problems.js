/** Do erro da API para o que a pessoa lê e pode fazer. A mensagem já vem pronta; aqui entram o título e a saída. */

/** next: entrar | atualizar | tentar | { href, name }. Sem next, só dá para fechar. */
const BY_CODE = {
  "sem-rede": ["Sem conexão", "tentar"],
  "sem-sessao": ["Entre de novo", "entrar"],
  "sem-permissao": ["Isso não é do seu papel", null],
  "fora-do-ar": ["Consulta fora do ar", "tentar"],
  "conta-desativada": ["Conta desativada", "atualizar"],
  "conta-suspensa": ["Reservas suspensas", "atualizar"],
  "cadastro-pendente": ["Falta terminar o cadastro", "atualizar"],
};
const BY_STATUS = { 401: BY_CODE["sem-sessao"], 403: ["Não foi possível", null], 404: ["Não está mais aqui", "atualizar"], 409: ["A situação mudou", "atualizar"], 410: ["O prazo passou", "atualizar"], 413: ["Arquivo grande demais", null], 422: ["Não deu para fazer", null], 429: ["Espere um pouco", "tentar"] };

/** Erro sem código é falha nossa: a pessoa não precisa ler o texto técnico. */
export function explain(e) {
  const known = e?.code || e?.status;
  const [title, next] = BY_CODE[e?.code] || BY_STATUS[e?.status] || ["Não deu certo", "tentar"];
  return { code: e?.code || "", status: e?.status, title, next, wait: e?.wait || 0, text: known ? e.message : "Algo deu errado do nosso lado. Tente de novo em instantes." };
}
