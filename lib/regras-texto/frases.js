/**
 * As partes dos termos e das dúvidas que dependem de uma regra. No texto, elas ficam entre chaves: {cancelar_ate}.
 * Assim o texto acompanha a regra que vale agora, também o que a equipe escreve no painel.
 * Frase que não se aplica fica vazia, e o parágrafo que sobrar vazio some.
 */
import { cnpjEscrito, conta, contatoEscrito, pixNoFeriado, dias, diaDaSemana, entre, folga, horas, janela, lista, porcento, reais, seguidas, suspensao } from "./escrever.js";

/** dados: { contatos, empresa, privacidade }, do painel. O que ainda não foi preenchido sai entre [[ ]], e a página diz que é minuta. */
export function frases(r, { contatos = {}, empresa = {}, privacidade = {} } = {}) {
  const pix = diaDaSemana(r.PAYOUT_DAY);
  const rede = r.ROW_SCOPE === "empresa";
  return {
    confirmar_entre: entre(r.CONFIRM_FROM, r.CONFIRM_UNTIL),
    confirmar_de: horas(r.CONFIRM_FROM),
    confirmar_ate: horas(r.CONFIRM_UNTIL),
    sem_confirmar: r.PAUSE_UNCONFIRMED ? `Quem não confirma perde o lugar e fica ${horas(r.PAUSE_UNCONFIRMED)} sem reservar.` : "Quem não confirma perde o lugar.",
    cancelar_ate: r.CANCEL_UNTIL ? `até ${horas(r.CANCEL_UNTIL)} antes do início` : "até a hora do início",
    faltas: lista(r.PAUSE_DAYS.map(suspensao)),
    faltas_janela: janela(r.ABSENCE_WINDOW),
    tolerancia: r.TOLERANCE ? `Uma diferença de até ${horas(r.TOLERANCE)} não muda o valor.` : "Cada minuto conta para o valor.",
    hora_extra: horas(r.EXTRA_MAX),
    reservar_dias: dias(r.BOOK_AHEAD),
    seguidas: r.ROW_MAX ? `A mesma pessoa faz no máximo ${seguidas(r.ROW_MAX)} ${rede ? "na mesma empresa, somando todas as unidades dela" : "na mesma unidade"}. Depois de ${folga(r.ROW_REST)} sem missão ${rede ? "naquela empresa" : "ali"}, a conta recomeça.` : "",
    repasse: pix.todo,
    repasse_dia: pix.nome,
    repasse_feriado: pixNoFeriado(r.PAYOUT_HOLIDAY),
    antecipar: r.ADVANCE_FEE ? `Antecipar tem uma taxa, hoje de ${porcento(r.ADVANCE_FEE)}, descontada de quem antecipa.` : "Antecipar não tem taxa hoje.",
    pagar: r.BILLING ? "A empresa paga por fatura, depois das missões, ou com saldo colocado antes." : "A empresa paga antes, com saldo.",
    recarga_min: reais(r.TOPUP_MIN ?? 0),
    acesso_meses: conta(r.ACCESS_KEEP ?? 6, "mês", "meses"),
    documentos_guarda: r.PAPERS_KEEP ? `apagamos as suas fotos. Os seus documentos e a sua carteira de trabalho ficam guardados por mais ${conta(r.PAPERS_KEEP, "mês", "meses")}, só para pedido oficial, e depois são apagados.` : "apagamos as suas fotos, os seus documentos e a sua carteira de trabalho.",
    contrato_guarda: r.CONTRACT_KEEP ? `Depois que a empresa encerra, o contrato e a procuração ficam por mais ${conta(r.CONTRACT_KEEP, "mês", "meses")}, e o resto é apagado.` : "Depois que a empresa encerra, ficam só o contrato e a procuração.",
    localizacao_missao: r.PLACE ? `Durante a missão, do check-in ao check-out e só com o aplicativo aberto na tela, a nossa equipe vê onde você está. A loja não vê. ${r.PLACE_REQUIRED ? "Sem liberar a localização, o check-in não abre. " : ""}Apagamos depois de ${dias(r.PLACE_KEEP)}.` : "Durante a missão, ela não é usada.",
    localizacao_dado: r.PLACE ? "localização durante a missão, se você liberar;" : "",
    seguro_horas: `${r.COVER_BEFORE ? `De ${horas(r.COVER_BEFORE)} antes do início` : "Do início"} ${r.COVER_AFTER ? `até ${horas(r.COVER_AFTER)} depois do fim` : "até o fim"}.`,
    razao_social: empresa.razao || "[[razão social]]",
    cnpj: cnpjEscrito(empresa.cnpj) || "[[número]]",
    endereco: empresa.endereco || "[[endereço completo]]",
    encarregado: privacidade.encarregado || "[[nome]]",
    encarregado_email: privacidade.email || "[[e-mail do encarregado]]",
    contato: contatoEscrito(contatos) || "pelo suporte do aplicativo",
    ...partes(r),
    // Nunca o número: dúvidas e resumo dos termos saem sem login, e o autônomo não pode ver quanto a empresa paga. A empresa vê nas Regras, ao publicar e no saldo.
    ...(r.COMPANY_FEE !== undefined && { taxa: "Você vê a taxa antes de publicar.", ...soDaEmpresa(r) }),
  };
}
/**
 * As frases que mudam de jeito, e não só de número: parte desligada, fatura ligada, uma suspensão só, funções trocadas.
 * Chave que já existe não muda de sentido: ela está em textos que alguém já aceitou. Precisou de outra frase? Crie outra chave.
 */
function partes(r) {
  const antecipa = r.ADVANCE !== false, curso = r.COURSES !== false, varias = r.PAUSE_DAYS.length > 1, faltas = lista(r.PAUSE_DAYS.map(suspensao));
  const pedidos = r.MIN_RATING?.some((n) => n > 0) === false ? "uma conquista" : "nota mínima ou uma conquista";
  return {
    antecipacao: !antecipa ? "" : r.ADVANCE_FEE ? `Antecipar tem uma taxa, hoje de ${porcento(r.ADVANCE_FEE)}, descontada de quem antecipa.` : "Antecipar não tem taxa hoje.",
    antecipar_como: antecipa ? "Quem quiser escolhe missões inteiras já confirmadas e vê o custo, o valor líquido e o prazo antes de aceitar." : "",
    e_antecipacao: antecipa ? "e antecipação" : "",
    seguro: r.INSURANCE === false ? "" : "Ainda vai ser definido.",
    exigencias: `${curso ? "treinamento, experiência comprovada, " : ""}nota mínima ou uma conquista`,
    exigencias_curso: curso ? `curso, ${pedidos}` : pedidos,
    carteira: curso ? "A carteira de trabalho digital, se a pessoa quiser enviar, serve só para comprovar experiência e pode dispensar o curso." : "",
    carteira_curso: curso ? "Se você já trabalhou na função, pode enviar a carteira de trabalho digital no lugar do curso." : "",
    faltas_tempo: varias ? `O tempo depende das faltas ${janela(r.ABSENCE_WINDOW)}: ${faltas}.` : `São ${faltas} por falta.`,
    faltas_conta: varias ? `${faltas}, conforme as faltas ${janela(r.ABSENCE_WINDOW)}` : `${faltas} por falta`,
    separa: r.BILLING ? "Com saldo, o valor da missão é separado ao publicar, e lugar vazio, falta e hora não trabalhada voltam. Na fatura, entram só as horas confirmadas." : "O valor da missão é separado ao publicar. Lugar vazio, falta e hora não trabalhada voltam para o saldo.",
    separa_resumo: `${r.BILLING ? "Com saldo, o" : "O"} valor é separado ao publicar, e o que não for usado volta.`,
    sem_saldo: r.BILLING ? "Quem paga com saldo não publica novas missões sem ele." : "Sem saldo, a empresa não publica novas missões.",
    manter_saldo: r.BILLING ? "manter saldo para as missões que publicar com ele e pagar em dia o que dever." : "manter saldo para as missões que publicar e pagar em dia o que dever.",
    funcoes: funcoesEscritas(r.ROLES),
  };
}
const MOSTRA = 8;
/** "Operador de caixa, reposição e outras funções feitas na loja": as que estão ligadas, na ordem do painel. */
function funcoesEscritas(todas) {
  const nomes = (Array.isArray(todas) ? todas : []).filter((f) => !f.inactive).map((f, i) => (i && !/^\p{Lu}{2}/u.test(f.name) ? f.name[0].toLowerCase() + f.name.slice(1) : f.name));
  if (!nomes.length) return "As que aparecem ao publicar.";
  return nomes.length > MOSTRA ? `${nomes.slice(0, MOSTRA).join(", ")} e outras funções feitas na loja.` : `${lista(nomes)}.`;
}
/** Só a empresa lê: de onde sai a taxa e o que volta. Também sai sem login, então nunca diz quanto é, nem que está em zero. */
function soDaEmpresa(r) {
  const porCima = r.FEE_FROM !== "desconto_trabalhador";
  return {
    taxa_de_onde: porCima ? "Ela entra por cima do valor das pessoas." : "Ela sai do valor das pessoas.",
    separa_duvida: r.BILLING ? "Com saldo, o valor é separado quando você publica, e o que não for usado, por lugar vazio, falta ou hora não trabalhada, volta. Na fatura, entram só as horas confirmadas." : "O valor é separado quando você publica. O que não for usado, por lugar vazio, falta ou hora não trabalhada, volta para o saldo.",
    resto_volta: `${r.BILLING ? "Com saldo, o" : "O"} resto volta para o saldo${porCima ? ", com a taxa" : ""}.`,
    falta_volta: `${r.BILLING ? "Com saldo, o" : "O"} valor ${porCima ? "e a taxa voltam" : "volta"} para o saldo.${r.BILLING ? " Na fatura, a falta não entra." : ""}`,
    pedir_curso: r.COURSES === false ? "" : "Você também pode pedir treinamento para a função.",
  };
}
/** Pergunta sobre uma parte desligada sai inteira. A parte é reconhecida pela chave que a resposta cita. */
const DA_PARTE = [["ADVANCE", /\{antecip/], ["INSURANCE", /\{seguro/]];
export const duvidasDe = (perguntas, r) => perguntas.filter(({ a }) => !DA_PARTE.some(([regra, cita]) => r[regra] === false && cita.test(a)));
/** Preenche qualquer texto, lista ou objeto de textos. Chave que não existe fica à vista: é erro de quem escreveu. */
export function preencher(texto, f) {
  if (typeof texto === "string") {
    const pronto = texto.replace(/\{([a-z_]+)\}/g, (tudo, k) => f[k] ?? tudo).replace(/ {2,}/g, " ").trim();
    // Sobrou só a marca do advogado: a frase que ela comentava não se aplica.
    return pronto !== texto && /^\[\[[^\]]*\]\]$/.test(pronto) ? "" : pronto;
  }
  if (Array.isArray(texto)) return texto.map((t) => preencher(t, f)).filter((t) => t !== "");
  if (texto && typeof texto === "object") return Object.fromEntries(Object.entries(texto).map(([k, v]) => [k, preencher(v, f)]));
  return texto;
}
/** Regras escritas nos textos que a pessoa aceita. Mudou uma, os termos sobem de versão. A taxa da empresa fica fora: o texto diz que ela existe, não quanto é. */
export const CITADAS = ["CONFIRM_FROM", "CONFIRM_UNTIL", "PAUSE_UNCONFIRMED", "CANCEL_UNTIL", "PAUSE_DAYS", "ABSENCE_WINDOW", "TOLERANCE", "EXTRA_MAX", "BOOK_AHEAD", "ROW_MAX", "ROW_REST", "ROW_SCOPE", "PAYOUT_DAY", "ADVANCE_FEE", "ADVANCE", "COURSES", "BILLING", "ACCESS_KEEP", "PAPERS_KEEP", "CONTRACT_KEEP", "PLACE", "PLACE_REQUIRED", "PLACE_KEEP"];
/**
 * "0.2" até uma regra citada mudar; depois "0.2.4", com o número da versão das regras em que isso aconteceu.
 * Razão social ou CNPJ trocados põem um traço e o número da troca: "0.2-31". A pessoa tem contrato com quem está escrito ali.
 */
export const versaoLegal = (base, versoes, donos = []) => {
  const ultima = Math.max(1, ...versoes.filter((v) => v.versao > 1 && v.mudou.some((m) => CITADAS.includes(m.regra))).map((v) => v.versao)), dono = Math.max(0, ...donos.map((d) => d.versao));
  return `${base}${ultima > 1 ? `.${ultima}` : ""}${dono ? `-${dono}` : ""}`;
};
