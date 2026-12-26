/** Os motivos prontos de quem analisa cadastros, documentos e contas, e o que cada um vai ler. Nada aqui chega à pessoa com a palavra "fraude". */
/** O arquivo não serviu: iguais aos de GET /recusas. [id, nome, o que a pessoa lê] */
export const SENT = [
  ["ilegivel", "Não dá para ler", "Não deu para ler o arquivo. Envie de novo, com a imagem inteira e nítida."],
  ["arquivo-errado", "Arquivo errado", "O arquivo não é o documento que pedimos. Confira e envie de novo."],
  ["incompleto", "Falta uma parte", "Falta uma parte do documento. Envie de novo, com todas as páginas."],
];
export const NEUTRAL = "Não conseguimos aceitar este documento. Fale com o suporte para saber o que fazer.";
/** O que a equipe viu de estranho. Vira a nota do alerta, que só a equipe lê. [id, nome, recusa da API] */
export const DOUBT = [["montada", "A imagem parece montada", "adulterado"], ["datas", "As datas não batem", "adulterado"], ["outra", "É o documento de outra pessoa", "suspeita"], ["numero", "O número não existe", "suspeita"]];
/** Cadastro que não entra. O nome é o que a pessoa lê. */
export const DENY = [["outra", "O documento é de outra pessoa"], ["dados", "Os dados não batem com o documento"], ["repetida", "Já existe outra conta com estes dados"]];
export const STOP = { autonomo: [["pedido", "A pessoa pediu"], ["regras", "Não seguiu as regras do Ponto União"], ["contato", "Não conseguimos falar com você"]], empresa: [["pedido", "A empresa pediu"], ["regras", "Não seguiu as regras do Ponto União"], ["contato", "Não conseguimos falar com a empresa"]] };
export const BLOCK = [["endereco", "Endereço da loja em análise"], ["resposta", "A loja não respondeu à equipe"], ["regras", "Não seguiu as regras do Ponto União"]];
export const FREE = [["conferido", "Conferi, e está tudo certo"], ["resolvido", "A empresa resolveu a pendência"], ["engano", "O bloqueio foi um engano"]];
export const BACK = [["pediu", "Pediu para voltar"], ["resolvido", "O problema foi resolvido"], ["engano", "Foi um engano"]];
export const CLEAR = [["original", "Mostrou o documento original"], ["contato", "Conferi com a própria pessoa"], ["engano", "Marquei por engano"]];
export const CONFIRM = [["sumiu", "Não respondeu ao nosso contato"], ["orgao", "O órgão emissor não reconhece o documento"], ["assumiu", "Confirmou que o documento não é verdadeiro"]];
export const LINK = [["socio", "Falei com um sócio da empresa"], ["contrato", "Está escrito no contrato social"], ["email", "A empresa confirmou por escrito"]];
/** Quem pode pedir os registros de acesso de quem já saiu. */
export const OFFICIAL = [["justica", "Ordem da Justiça"], ["autoridade", "Pedido por escrito de uma autoridade"]];
export const IDENTITY = [["video", "Chamada de vídeo com o documento na mão"], ["presencial", "A pessoa veio com o documento"], ["dados", "Confirmou os dados do cadastro por telefone"]];
export const ASK_DOC = [["vencido", "O documento que temos venceu"], ["falta", "Este documento está faltando"], ["mudou", "Os dados mudaram"]];
export const LINKS = [["socio", "Sócio"], ["procurador", "Procurador"], ["convidado", "Convidado"]];
export const linkName = (id) => LINKS.find(([x]) => x === id)?.[1] || "Ainda não definida";
export const PAPER = { ok: "Aprovada", analise: "Em análise", falta: "Não enviada", suporte: "Em verificação" };
export const quote = (t) => `“${t}”`;
