/**
 * O que nenhum texto trocado pela equipe pode ter. As mesmas contas da API (src/utils/conteudo-texto.js); o teste textos-do-painel compara as duas.
 * Aqui a recusa é dita em palavras simples, enquanto a pessoa escreve.
 */
const HTML = /<\/?[a-z!][^>]*>?/i, CODIGO = /(?:java|vb)script\s*:|data\s*:\s*text\/html/i;
export const temCodigo = (t) => HTML.test(t) || CODIGO.test(t);
export const acusa = (t) => /fraud|golpe|adulterad|falsific/i.test(t);
/** A tela bloqueada fica à vista de qualquer um. */
export const temSegredo = (t) => /R\$|\{valor\}|\bCPF\b|\bCNPJ\b|(?<!\d)\d{6}(?!\d)|\d{3}\.\d{3}\.\d{3}-\d{2}/i.test(t);

const UNIDADES = "zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove".split(" ");
const DEZENAS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const porExtenso = (n) => (n < 20 ? UNIDADES[n] : n < 100 ? DEZENAS[Math.floor(n / 10)] + (n % 10 ? ` e ${UNIDADES[n % 10]}` : "") : "cem");
const semAcento = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const OUTRAS = /adiciona|antecip/, DA_EMPRESA = /taxa (?:do ponto|da empresa|da plataforma|por missao)|empresa paga (?!adic)|cobra|por cima/;
const escritas = (pct) => {
  const [inteiro, resto = ""] = String(pct).split("."), casas = resto ? `[.,]${resto}0*` : "(?:[.,]0+)?";
  const letras = Number.isInteger(pct) && pct <= 100 ? `|(?<![a-z])(?<! e )${semAcento(porExtenso(pct))}` : "";
  return new RegExp(`(?:(?<![\\d.,])0*${inteiro}${casas}${letras})\\s*(?:%|％|por\\s?cento|porcento)`, "g");
};
/** A porcentagem da taxa da empresa, escrita à mão. taxas: a inicial, a de agora e as de cada função. Devolve o trecho, ou "". */
export function taxaEscrita(texto, taxas) {
  for (const parte of semAcento(texto).split(/[;:!?\n]|[.,](?!\d)/)) {
    if (OUTRAS.test(parte) && !DA_EMPRESA.test(parte)) continue;
    for (const t of taxas) { const achou = parte.match(escritas(t))?.[0]; if (achou) return achou.trim(); }
  }
  return "";
}
export const feesOf = (values) => [...new Set([10, values.COMPANY_FEE, ...(values.ROLES ?? []).map((r) => r.rules?.COMPANY_FEE)].filter((n) => n > 0))];

/** Os dados que o sistema preenche. No texto eles ficam entre chaves; na tela, viram uma etiqueta com nome comum. [nome, exemplo] */
export const DATA_NAMES = {
  missao: ["Missão", "Operador de caixa, amanhã, 14h às 18h"], funcao: ["Função", "Operador de caixa"], loja: ["Loja", "Mercado Modelo"], unidade: ["Unidade", "Centro"], pessoa: ["Nome da pessoa", "Caio"], pessoas: ["Quantas pessoas", "2 pessoas"], saidas: ["Quantos sem check-out", "1"],
  falta: ["Quanto falta", "3 horas"], prazo: ["Prazo", "2 horas"], minutos: ["Minutos", "10"], ate: ["Até quando", "28/12, às 14h"], dia: ["Dia", "Ontem"], data: ["Data", "02/01"], quando: ["Dia e hora", "28/12, 9h às 12h"], valor: ["Valor", "R$ 320,00"], limite: ["Limite do mês", "R$ 5.000,00"],
  mes: ["Mês", "Dezembro de 2026"], ano: ["Ano", "2026"], quantos: ["Quantos", "4"], turma: ["Turma", "Turma de Caixa"], turmas: ["Turmas", "Caixa na prática"], lugar: ["Lugar", "Rua Exemplo, 100"], curso: ["Curso", "Operador de caixa"], funcoes: ["Funções", "Operador de caixa e Reposição"], motivo: ["Motivo", "Conferimos os registros da loja."],
  explicacao: ["Explicação da equipe", "Fale com o suporte para saber o que falta."], situacao: ["Situação", "Você já pode reservar de novo."], onde: ["Onde", "Sua publicação"], pontos: ["Pontos", "5 pontos"], reservas: ["Reservas", "Reposição, 28/12, 8h às 12h"],
  empresa: ["Nome da empresa", "Mercado Modelo"], nome: ["Nome da pessoa", "Rui"], dias: ["Quantos dias", "7 dias"], titulo: ["Título do aviso", "Sua fatura vence hoje"], primeiro: ["Primeiro aviso", "A loja confirmou suas horas."], contato: ["Contatos", "pelo suporte do aplicativo"], texto: ["O que você escreveu", "Falta um documento."],
  // Os que vêm das regras: o exemplo é o valor de agora, preenchido na tela.
  confirmar_entre: ["Prazo para confirmar"], confirmar_de: ["Quando a confirmação abre"], confirmar_ate: ["Quando a confirmação fecha"], sem_confirmar: ["O que acontece sem confirmar"], cancelar_ate: ["Prazo para cancelar"], faltas: ["Suspensões por falta"], faltas_janela: ["Tempo das faltas"],
  localizacao_missao: ["Localização na missão"], localizacao_dado: ["Localização, na lista de dados"],
  tolerancia: ["Tolerância"], hora_extra: ["Tempo a mais"], reservar_dias: ["Dias para reservar"], seguidas: ["Limite de missões seguidas"], repasse: ["Dia do Pix"], repasse_dia: ["Dia do Pix, só o nome"], repasse_feriado: ["Se o Pix cair em feriado"], antecipar: ["Taxa da antecipação"], pagar: ["Como a empresa paga"], recarga_min: ["Menor recarga"], acesso_meses: ["Guarda dos acessos"], documentos_guarda: ["Guarda dos documentos"], contrato_guarda: ["Guarda do contrato da empresa"],
  seguro_horas: ["Horas do seguro"], razao_social: ["Razão social"], cnpj: ["CNPJ"], endereco: ["Endereço da sede"], encarregado: ["Encarregado dos dados"], encarregado_email: ["E-mail do encarregado"], antecipacao: ["Frase da antecipação"], antecipar_como: ["Como antecipar"], e_antecipacao: ["“e antecipação”"], seguro: ["Frase do seguro"],
  exigencias: ["O que a missão pede"], exigencias_curso: ["O que a missão pede, com curso"], carteira: ["Carteira de trabalho"], carteira_curso: ["Carteira no lugar do curso"], faltas_tempo: ["Tempo de cada falta"], faltas_conta: ["Resumo das faltas"], separa: ["Quando o valor é separado"], separa_resumo: ["Resumo do valor separado"], sem_saldo: ["Sem saldo"], manter_saldo: ["Manter saldo"],
  taxa: ["Frase da taxa"], taxa_de_onde: ["De onde sai a taxa"], separa_duvida: ["O que volta para o saldo"], resto_volta: ["O resto volta"], falta_volta: ["A falta volta"], pedir_curso: ["Pedir curso"],
};
export const keyName = (k) => DATA_NAMES[k]?.[0] ?? "Dado do sistema";
export const keysIn = (t = "") => [...t.matchAll(/\{([a-z_]+)\}/g)].map((m) => m[1]);
/** Para o histórico e a conferência: o texto com os nomes comuns no lugar dos dados. */
export const readable = (t = "") => t.replace(/\{([a-z_]+)\}/g, (_, k) => `(${keyName(k).toLowerCase()})`);
/** O texto como a pessoa recebe. live: os valores das regras de agora. */
/** O dado da empresa que ainda não foi preenchido em Contatos nunca aparece com colchetes. */
export const filled = (t) => (typeof t === "string" ? t.replace(/\[\[(.+?)\]\]/g, "(falta $1)") : t);
export const withExamples = (t = "", live = {}) => t.replace(/\{([a-z_]+)\}/g, (_, k) => filled(live[k]) ?? DATA_NAMES[k]?.[1] ?? keyName(k)).replace(/ {2,}/g, " ").trim();

/** O que está errado em um texto, em uma frase, ou "". rules: { max, min, need, keys, neutral, phone, empty, fees, free } */
export function textProblem(t, { max, min, need = [], keys = [], neutral, phone, empty, fees = [], free } = {}) {
  const v = t.trim();
  if (!v) return empty ? "" : "Escreva alguma coisa.";
  if (max && v.length > max) return `Ficou longo. Tire ${v.length - max} ${v.length - max === 1 ? "letra" : "letras"}.`;
  if (min && v.length < min) return `Explique um pouco mais: pelo menos ${min} letras. A pessoa vai ler.`;
  if (temCodigo(v)) return "Use só palavras. Os sinais < e > não cabem aqui.";
  if (keysIn(v).some((k) => !keys.includes(k)) || /[{}]/.test(v.replace(/\{[a-z_]+\}/g, ""))) return "Os sinais { e } não cabem aqui.";
  const out = need.find((k) => !keysIn(v).includes(k)); if (out) return `Falta “${keyName(out)}”. Toque no botão para pôr de volta.`;
  const fee = !free && taxaEscrita(v, fees); if (fee) return `Tire “${fee}”. A taxa muda no painel, e quem trabalha também lê este texto. Escreva: “Você vê a taxa antes de publicar.”`;
  if (neutral && acusa(v)) return "Não acuse ninguém: quem está em verificação lê este texto. Diga de outro jeito.";
  if (phone && temSegredo(v)) return "Este aviso aparece com o celular bloqueado. Tire valores e documentos.";
  return "";
}
