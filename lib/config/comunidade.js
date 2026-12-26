/** O que a equipe ajusta na Comunidade, como GET /v1/config mostra. Igual ao da API (src/config/conteudo/comunidade.js), com um teste que acusa a diferença. */
const COMUNIDADE = {
  publicacaoPassaAntes: true, comentarioPassaAntes: false, comFoto: true, missoesParaPublicar: 0,
  suspensa: "ler", verificacao: "ler", desativada: "ler",
  limites: { nome: 30, lugar: 40, apresentacao: 160, publicacao: 500, comentario: 300, publicacoesPorDia: 5, comentariosPorDia: 50 },
  assuntos: [["conversa", "Conversa"], ["chegada", "Chegada"], ["trabalho", "No trabalho"], ["dinheiro", "Dinheiro"], ["cuidado", "Cuidado"]],
  motivos: [["ofensa", "Ofende ou ameaça alguém"], ["dados", "Mostra dados de alguém"], ["mentira", "Conta algo que não é verdade"], ["propaganda", "Propaganda ou venda"], ["improprio", "Foto ou texto impróprio"], ["outro", "Outro motivo"]],
  aviso: "Quem trabalha pelo Ponto União vai ver o que você escolher mostrar. As empresas não veem. Seu CPF, telefone, e-mail, Pix, ganhos e as lojas onde você trabalha nunca aparecem.",
  combinado: ["Trate todo mundo com respeito.", "Não coloque telefone, documento nem o nome de outra pessoa.", "Não conte segredos nem dados das lojas."],
};
export default COMUNIDADE;

const PODE = ["publicar", "ler", "nada"];
/** O que falta ou veio quebrado volta ao inicial: sem assunto ou motivo, ninguém publica nem denuncia. */
export function arrumarComunidade(v, texto) {
  const b = COMUNIDADE, x = v && typeof v === "object" ? v : {};
  const sim = (k) => (typeof x[k] === "boolean" ? x[k] : b[k]), quanto = (n, base, min) => (Number.isInteger(n) && n >= min ? n : base), pode = (k) => (PODE.includes(x[k]) ? x[k] : b[k]);
  const pares = (k) => { const l = Array.isArray(x[k]) ? x[k].filter((p) => Array.isArray(p) && texto(p[0]) && texto(p[1])).map(([id, nome]) => [texto(id), texto(nome)]) : null; return l?.length ? l : b[k]; };
  return {
    publicacaoPassaAntes: sim("publicacaoPassaAntes"), comentarioPassaAntes: sim("comentarioPassaAntes"), comFoto: sim("comFoto"), missoesParaPublicar: quanto(x.missoesParaPublicar, b.missoesParaPublicar, 0),
    suspensa: pode("suspensa"), verificacao: pode("verificacao"), desativada: pode("desativada"),
    limites: Object.fromEntries(Object.entries(b.limites).map(([k, n]) => [k, quanto(x.limites?.[k], n, 1)])),
    assuntos: pares("assuntos"), motivos: pares("motivos"), aviso: texto(x.aviso) || b.aviso,
    combinado: Array.isArray(x.combinado) ? x.combinado.map(texto).filter(Boolean) : b.combinado,
  };
}
