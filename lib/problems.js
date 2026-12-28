/** Do erro da API para o que a pessoa lê e pode fazer. A mensagem já vem pronta; aqui entram o título e a saída. */

/** next: entrar | atualizar | tentar | { href, name }. Sem next, só dá para fechar. */
const BY_CODE = {
  "sem-rede": ["Sem conexão", "tentar"],
  "sem-sessao": ["Entre de novo", "entrar"],
  "sem-permissao": ["Isso não é do seu papel", null],
  "fora-do-ar": ["Fora do ar agora", "tentar"],
  "conta-desativada": ["Conta desativada", "atualizar"],
  // 409: o CPF ou CNPJ do cadastro é de uma conta suspensa. 403: a pessoa pediu para excluir e a conta ficou inativada.
  "conta-suspensa": ["Conta suspensa", null],
  "conta-suspensa/403": ["Conta inativada", null],
  "suspensa": ["Reservas suspensas", "atualizar"],
  "conta-em-verificacao": ["Conta em verificação", "atualizar"],
  "sem-procuracao": ["Falta a procuração", { href: "/empresa/documentos", name: "Abrir Documentos" }],
  "fale-com-suporte": ["Fale com o suporte", null],
  "cadastro-pendente": ["Falta terminar o cadastro", "atualizar"],
  // Nada mudou: é só esperar e repetir.
  // O mesmo Pix em outra recarga: a mensagem diz qual. Repetir não resolve.
  "pix-repetido": ["Este Pix já entrou", null],
  "nao-chegou": ["Ainda não chegou", "tentar"],
  "espere": ["Espere um pouco", "tentar"],
  // Outra pessoa, ou outro aparelho, chegou antes. A API responde 422, e a saída é ver como ficou.
  ...Object.fromEntries(["horas-confirmadas", "situacao", "ja-comecou", "missao-cancelada", "vagas", "ja-avaliou", "extra-pedida", "requisitos", "horario-ocupado", "horario-de-turma", "cancelada", "perdeu-lugar", "reserva-caiu", "ja-terminou", "empresa-parada", "prazo", "ja-avaliada", "sem-suspensao", "so-falta", "fora-da-janela", "seguidas", "documento-em-analise", "documento-recusado", "carteira-em-analise", "ja-decidido", "ja-respondida", "etapa", "ja-esta", "encerrada", "sem-pedido", "turma-cancelada", "turma-passou"].map((code) => [code, ["A situação mudou", "atualizar"]])),
};
const BY_STATUS = { 400: ["Confira os dados", null], 401: BY_CODE["sem-sessao"], 403: ["Não foi possível", null], 404: ["Não está mais aqui", "atualizar"], 409: ["A situação mudou", "atualizar"], 410: ["O prazo passou", "atualizar"], 413: ["Arquivo grande demais", null], 422: ["Não deu para fazer", null], 429: ["Espere um pouco", "tentar"] };

/** Erro sem código é falha nossa: a pessoa não precisa ler o texto técnico. */
export function explain(e) {
  const known = e?.code || e?.status;
  const [title, next] = BY_CODE[`${e?.code}/${e?.status}`] || BY_CODE[e?.code] || BY_STATUS[e?.status] || ["Não deu certo", "tentar"];
  return { code: e?.code || "", status: e?.status, title, next, wait: e?.wait || 0, text: known ? e.message : "Algo deu errado do nosso lado. Tente de novo em instantes." };
}
