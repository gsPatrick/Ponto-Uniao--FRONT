/**
 * Pessoas, empresas e pedidos de exemplo do painel da equipe. Tudo inventado e sempre igual no mesmo dia.
 * size: "vazio", "poucos", "normal" ou "muitos". O que a equipe faz não muda nada aqui: fica em services/equipe/store.
 */
import { withFee } from "@/lib/fee";
import { addDays, monthKey, parse, ROLES, role } from "@/lib/missions";
import { ADVANCE_FEE, COMPANY_FEE } from "@/lib/rules";

const SIZES = {
  vazio: { pessoas: 0, empresas: 0, recargas: 0, semana: 0, antes: 0, cadastros: 0, missoes: 0, horas: 0, negadas: 0, suspensoes: 0, pedidos: 0, turmas: 0, alertas: 0 },
  poucos: { pessoas: 3, empresas: 2, recargas: 1, semana: 2, antes: 1, cadastros: 1, missoes: 3, horas: 1, negadas: 0, suspensoes: 0, pedidos: 1, turmas: 1, alertas: 0 },
  normal: { pessoas: 48, empresas: 16, recargas: 14, semana: 34, antes: 6, cadastros: 11, missoes: 60, horas: 5, negadas: 3, suspensoes: 4, pedidos: 15, turmas: 7, alertas: 2 },
  muitos: { pessoas: 430, empresas: 130, recargas: 170, semana: 390, antes: 64, cadastros: 120, missoes: 520, horas: 42, negadas: 26, suspensoes: 31, pedidos: 160, turmas: 60, alertas: 24 },
};
const FIRST = ["Paulo", "Lia", "Caio", "Rute", "Davi", "Nina", "Igor", "Bia", "Leo", "Ana", "Teo", "Gil", "Rosa", "Hugo", "Iara", "Saulo", "Elis", "Breno", "Maria Aparecida", "Jonas"];
const LAST = ["Reis", "Souza", "Martins", "Lima", "Rocha", "Prado", "Melo", "Campos", "Farias", "Dias", "Ramos", "Castro", "Nogueira", "Teles", "Viana", "Brito", "Moura", "Paiva", "Queiroz", "do Nascimento Albuquerque", "Serpa", "Leal", "Fontes"];
const SHOPS = ["Mercado", "Padaria", "Atacado", "Hortifrúti", "Farmácia", "Empório"];
const TREES = ["Ipê", "Jatobá", "Aroeira", "Cedro", "Peroba", "Angico", "Imbuia", "Canela", "Araucária", "Pitanga", "Guabiroba", "Cambará", "Sibipiruna", "Jequitibá", "Embaúba", "Caroba", "Paineira", "Tarumã", "Grumixama", "Butiá", "Jerivá", "Açoita-Cavalo do Vale dos Sinos"];
const CITIES = ["Novo Hamburgo", "São Leopoldo", "Campo Bom", "Estância Velha", "Sapiranga"];
const PLACES = ["Centro", "Rio Branco", "Vila Nova", "Boa Vista"];
const plain = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]+/g, ".");
const two = (n) => String(n % 100).padStart(2, "0");
const cents = (n) => Math.round(n * 100) / 100;
const at = (day, n) => `${day}T${two(8 + (n * 7) % 13)}:${two((n * 13) % 60)}`;

function pessoa(i, day) {
  const nome = `${FIRST[i % FIRST.length]} ${LAST[(i * 7 + Math.floor(i / FIRST.length)) % LAST.length]}`;
  const tipo = ["cpf", "email", "celular", "aleatoria"][i % 4];
  const email = `${plain(nome)}${i}@exemplo.com`;
  const cpf = `${two(i * 3)}9.${two(i * 7)}4.${two(i)}8-${two(i * 5)}`;
  const chave = { cpf, email, celular: `(51) 90000-${two(i)}${two(i * 3)}`, aleatoria: `exemplo0-${two(i)}${two(i)}-4000-8000-0000000000${two(i)}` }[tipo];
  const off = i % 17 === 9;
  return {
    id: `pe${i}`, nome, email, celular: `(51) 90000-${two(i)}${two(i * 3)}`, cpf: `•••.${cpf.slice(4, 11)}-••`, cidade: CITIES[i % CITIES.length], desde: addDays(day, -12 - (i * 11) % 200),
    situacao: off ? "desativada" : "ativa", motivo: off ? "Os documentos venceram e não foram trocados." : "", nota: [4.9, 4.7, 4.5, 4.8, 4.2][i % 5], feitas: 2 + (i * 7) % 60, faltas: i % 9 === 4 ? 1 : 0,
    pix: i % 19 === 6 ? null : { tipo, chave }, receber: off ? 0 : [0, 72, 80, 108, 144][i % 5], funcoes: [ROLES[i % 7].name, ROLES[(i + 3) % 7].name],
  };
}
function empresa(i, day) {
  const nome = ["Empório Exemplo", "Padaria Exemplo"][i] || `${SHOPS[i % SHOPS.length]} ${TREES[(i * 5 + Math.floor(i / TREES.length)) % TREES.length]}`;
  const off = i % 23 === 7, debt = i % 15 === 11;
  return {
    id: `em${i}`, nome, razao: `${nome} Exemplo Ltda.`, cnpj: `${two(i * 3)}.${two(i)}5.${two(i * 7)}8/0001-••`, responsavel: `${FIRST[(i * 3) % 18]} ${LAST[(i * 5) % 19]}`, email: `contato@${plain(nome)}.exemplo.com`,
    telefone: `(51) 3000-${two(i)}${two(i * 3)}`, cidade: CITIES[(i * 2) % CITIES.length], desde: addDays(day, -20 - (i * 9) % 180), situacao: off ? "desativada" : debt ? "bloqueada" : "ativa", origem: debt ? "divida" : "", motivo: off ? "A empresa fechou a loja." : debt ? "Há fatura vencida sem pagamento." : "", missoes: 3 + (i * 5) % 40,
    unidades: PLACES.slice(0, 1 + (i % 3)).map((u, n) => ({ id: u, nome: u, saldo: off ? 0 : [1480, 620, 92.4, 3150, 0, 845.5][(i + n) % 6] })), movimentos: [],
  };
}
/** Uma missão de exemplo. back: dias atrás (negativo, à frente). */
function missao(i, back, size, day) {
  const job = ROLES[(i * 5) % 7], hours = 4 + (i % 3), seats = 1 + (i % 4), e = i % size.empresas;
  const over = back > 0, taken = over ? seats : Math.min(seats, i % 5);
  return {
    id: `mi${i}`, empresa: `em${e}`, unidade: PLACES[i % (1 + (e % 3))], role: job.id, date: addDays(day, -back), start: 7 + (i * 3) % 12, hours, seats, rate: job.rate, taxa: COMPANY_FEE, cancelada: i % 13 === 5, fechada: over && back > 2,
    pessoas: Array.from({ length: taken }, (_, n) => ({ id: `pe${(i * 3 + n) % size.pessoas}`, status: over ? (i % 11 === 3 && !n ? "falta" : "finalizada") : ["reservada", "confirmada"][(i + n) % 2], ok: over && back > 2, valor: job.rate * hours })),
  };
}
const itens = (i, n, day, size) => Array.from({ length: n }, (_, k) => { const job = ROLES[(i + k * 3) % 7], e = empresa((i + k) % size.empresas, day); return { role: job.id, place: e.nome, date: addDays(day, -2 - k), pay: job.rate * (4 + ((i + k) % 3)) }; });
const TALKS = [
  ["suporte", "autonomo", "Não consegui fazer o check-in", "Cheguei às 8h e o código da loja não funcionava. A gerente liberou a entrada."],
  ["suporte", "empresa", "Como mudo a loja de um gerente?", "O Rui agora cuida da loja do Centro e continua vendo a outra."],
  ["carteira", "autonomo", "Carteira de trabalho", "Já trabalhei dois anos como operador de caixa."],
  ["lgpd", "autonomo", "Cópia dos meus dados", "Quero saber o que vocês têm guardado sobre mim."],
  ["documento", "autonomo", "Comprovante de endereço", ""],
  ["valor", "autonomo", "Horas a menos", "Fiquei uma hora a mais e o valor veio sem ela."],
  ["documento", "empresa", "Contrato social", ""],
  ["suporte", "autonomo", "Troquei de celular", "Não recebo mais os avisos no aparelho novo."],
  ["lgpd", "empresa", "Corrigir um dado", "O nome da rua mudou. Está errado no cadastro."],
  ["carteira", "autonomo", "Carteira de trabalho", "Tenho registro de repositor e de padeiro."],
];
function turma(i, day, size) {
  const job = ROLES[(i * 2) % 7], seats = [12, 8, 20, 15][i % 4], back = [-3, -9, 2, -5, 6, -14, 0][i % 7] - Math.floor(i / 7) * (i % 2 ? 3 : -2), people = Math.min(seats, size.pessoas, i % 5 === 3 ? seats : 2 + (i * 3) % 9);
  return {
    id: `tu${i}`, name: `Curso de ${job.name.toLowerCase()}`, curso: job.id, text: "Aula com prática, em turma pequena.", place: `Rua Exemplo, ${100 + i}, Centro, ${CITIES[i % CITIES.length]}`, how: "Leve um documento com foto.", date: addDays(day, -back), start: 9 + (i % 3) * 2.5, hours: 3, seats, canceled: i % 11 === 5, reason: i % 11 === 5 ? "O instrutor não pode ir neste dia." : "",
    people: Array.from({ length: people }, (_, n) => ({ id: `pe${(i * 5 + n) % size.pessoas}`, on: at(addDays(day, -back - 6), n), name: pessoa((i * 5 + n) % size.pessoas, day).nome, stage: back > 4 ? ["concluiu", "concluiu", "faltou"][n % 3] : null })),
  };
}
function alerta(i, day, size) {
  const p = pessoa((i * 7 + 3) % size.pessoas, day);
  return { id: `al${i}`, conta: p.id, nome: p.nome, area: "autonomo", doc: i % 2 ? "Comprovante de endereço" : "Carteira de trabalho", motivo: i % 2 ? "Documento adulterado" : "Suspeita de fraude", nota: "As datas não batem com o que a pessoa contou.", em: at(addDays(day, -1 - (i % 5)), i), trava: true, situacao: "aberto", resposta: "" };
}
function cadastro(i, day, size) {
  const area = i % 3 === 2 ? "empresa" : "autonomo", person = pessoa(size.pessoas + i, day), shop = empresa(size.empresas + 2 + i, day);
  const situacao = i % 5 === 4 ? "corrigir" : "analise";
  const base = { id: `ca${i}`, area, situacao, enviadoEm: at(addDays(day, -((i * 2) % 5)), i), revisao: i % 7 === 3, motivos: situacao === "corrigir" ? { [area === "empresa" ? "contrato" : "selfie"]: "A imagem ficou escura." } : {}, motivo: "" };
  return area === "empresa"
    ? { ...base, nome: shop.nome, email: shop.email, cidade: shop.cidade, dados: [["Razão social", shop.razao], ["CNPJ", shop.cnpj], ["Responsável", shop.responsavel], ["Telefone", shop.telefone], ["E-mail", shop.email], ["Primeira loja", `${shop.unidades[0].nome}, ${shop.cidade}`]], docs: [{ id: "contrato", name: "Contrato social" }, { id: "responsavel", name: "Documento do responsável" }] }
    : { ...base, nome: person.nome, email: person.email, cidade: person.cidade, dados: [["CPF", person.cpf], ["Nascimento", `1${i % 9}/0${1 + (i % 9)}/19${80 + (i % 19)}`], ["Celular", person.celular], ["E-mail", person.email], ["Endereço", `Rua Exemplo, ${100 + i}, ${person.cidade}`], ["Funções", person.funcoes.join(", ")]], docs: [{ id: "identidade", name: "Documento com foto" }, { id: "selfie", name: "Selfie" }] };
}

function make(id, day) {
  const size = SIZES[id] || SIZES.normal;
  const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const friday = addDays(day, -((parse(day).getDay() + 2) % 7));
  const pessoas = list(size.pessoas, (i) => pessoa(i, day)), empresas = list(size.empresas, (i) => empresa(i, day));
  const payable = pessoas.filter((p) => p.pix);
  const pix = (i, tipo) => {
    const early = tipo === "antecipado", lines = itens(i + (early ? 9 : 0), 1 + (i % 4), day, size), gross = lines.reduce((t, x) => t + x.pay, 0);
    const taxa = early ? cents((gross * ADVANCE_FEE) / 100) : 0;
    const situacao = !early && i % 12 === 5 ? "falhou" : i % 9 === 7 ? "pago" : "enviando";
    const asked = early ? at(addDays(day, -(i % 3 === 2 ? 4 : i % 2)), i) : at(friday, 0);
    return { id: `${early ? "an" : "rs"}${i}`, pessoa: payable[(i * (early ? 3 : 1)) % payable.length].id, tipo, dia: early ? asked.slice(0, 10) : friday, itens: lines, taxa, total: cents(gross - taxa), situacao, pedidoEm: asked, pagoEm: situacao === "pago" ? at(day, i) : "", motivo: situacao === "falhou" ? "O banco não encontrou esta chave." : "" };
  };
  const dispute = (tipo, base, i, extra) => ({ id: `${tipo.slice(0, 2)}${i}`, tipo, missao: { ...missao(base + i, 1 + (i % 4), size, day), cancelada: false, fechada: false }, pessoa: `pe${(i * 5 + base / 1000) % size.pessoas}`, em: addDays(day, -(i % 4)), ...extra });
  const months = list(size.empresas ? 12 : 0, (back) => monthKey(day, back));
  return {
    pessoas, empresas,
    recargas: list(size.recargas, (i) => {
      const e = empresas[(i * 3) % empresas.length], fase = ["conferencia", "conferencia", "conferencia", "conferencia", "aguardando", "recusada", "confirmada"][i % 7], asked = at(addDays(day, -(i % 4)), i), done = ["recusada", "confirmada"].includes(fase);
      return { id: `re${i}`, empresa: e.id, unidade: e.unidades[i % e.unidades.length].id, valor: [500, 1000, 250, 2000, 780][i % 5], fase, por: e.responsavel, pedidaEm: asked, informadaEm: fase === "aguardando" ? "" : asked, comprovante: i % 3 !== 1, conferidaEm: done ? at(day, i) : "", recebido: null, motivo: fase === "recusada" ? "O Pix não apareceu na conta." : "" };
    }),
    repasses: [...list(Math.min(size.semana, payable.length), (i) => pix(i, "semanal")), ...list(size.antes, (i) => pix(i, "antecipado"))],
    cadastros: list(size.cadastros, (i) => cadastro(i, day, size)),
    missoes: list(size.missoes, (i) => missao(i, ((i * 7) % 24) - 6, size, day)),
    disputas: [
      ...list(size.horas, (i) => { const { start, hours } = missao(1000 + i, 1, size, day); return dispute("horas", 1000, i, { pediu: { from: start, to: start + hours, hours, texto: "Fiquei até o fim. O caixa estava cheio e ninguém me passou o código de saída." }, loja: { from: start, to: start + hours - 1.5, hours: hours - 1.5, texto: "A pessoa saiu antes do combinado." } }); }),
      ...list(size.negadas, (i) => dispute("negada", 2000, i, { motivo: ["cheio", "cadastro", "roupa"][i % 3], pediu: { texto: "Cheguei no horário e disseram que não precisavam mais de mim." }, loja: { texto: "A pessoa chegou depois do horário e sem o uniforme combinado." } })),
      ...list(size.suspensoes, (i) => dispute("suspensao", 3000, i, { ate: addDays(day, 1 + (i % 6)), pediu: { motivo: ["Problema de saúde", "Transporte", "Emergência em casa"][i % 3], texto: "Tive uma emergência e não consegui avisar a tempo." }, loja: { texto: "" } })),
    ],
    pedidos: list(size.pedidos, (i) => {
      const [tipo, area, assunto, texto] = TALKS[i % TALKS.length], who = area === "empresa" ? empresas[i % empresas.length] : pessoas[(i * 3) % pessoas.length];
      return { id: `pd${i}`, tipo, area, conta: who.id, assunto, texto, em: at(addDays(day, -(i % 6)), i), situacao: i % 6 === 5 ? "encerrado" : "enviado", conversa: [], ...(tipo === "valor" && { item: itens(i, 1, day, size)[0] }), ...(["documento", "carteira"].includes(tipo) && i % 3 !== 1 && { troca: { em: addDays(day, -60 - i) } }), ...(tipo === "carteira" && { funcoes: [...new Set([ROLES[i % 4].id, ROLES[(i + 3) % 7].id])] }) };
    }),
    turmas: list(size.turmas, (i) => turma(i, day, size)),
    alertas: list(size.alertas, (i) => alerta(i, day, size)),
    /** O que o Ponto União ganhou por mês em cada empresa. Só horas confirmadas. */
    ganhos: empresas.flatMap((e, i) => months.slice(0, 1 + (i * 5) % 12).map((mes, back) => { const quantas = 1 + ((i + back) % 6), base = quantas * (72 + ((i * 11 + back) % 5) * 18); return { mes, empresa: e.id, quantas, base, taxa: cents(withFee(base, COMPANY_FEE) - base) }; })),
    adiantados: months.map((mes, back) => ({ mes, quantas: 1 + (back % 4) * 2, taxa: cents((1 + (back % 4) * 2) * 2.4) })),
  };
}
let kept = {};
export default function samples(size, day) {
  if (kept.size !== size || kept.day !== day) kept = { size, day, data: make(size, day) };
  return kept.data;
}
export const jobName = (id) => role(id)?.name || id;
