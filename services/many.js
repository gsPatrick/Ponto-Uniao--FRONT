/**
 * Demonstração: a conta com o máximo de tudo, para ver a área cheia. Textos no limite de cada campo, valores enormes e listas longas.
 * Ligar guarda os ajustes que a pessoa tinha; desligar ou recomeçar devolve.
 */
import { addDays, parse, today } from "@/lib/missions";
import { FIRST_RULES } from "@/lib/rules";
import { ME, editData, resetDemo } from "@/services/missions";
import { companyStore, workerStore } from "@/services/settings";

const KEY = "ponto.muitos"; // os ajustes de antes
const LONG = "Wolfeschlegelsteinhausenbergerdorffvoralternwarengewissenhaf"; // 60 letras, sem espaço
const MAX = 9999999.99;
const SAY = "Procure a pessoa responsável na entrada de serviço e avise que chegou para a missão. ";
const STORE = "Supermercadosdistribuidoresreunidosltdaa"; // 40 letras, o limite do nome da empresa
const MAIL = `${"a".repeat(64)}@exemplo.com.br`;
const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
const say = (n) => SAY.repeat(Math.ceil(n / SAY.length)).slice(0, n).trim();

// A missão guarda o id da unidade, e na demonstração ele é o próprio nome: é o que o autônomo lê.
const unit = (i) => (i ? `Unidade Zona Norte ${String(i).padStart(2, "0")}` : "Itaquaquecetuba Centro");
const UNITS = many(50, (i) => ({ id: unit(i), nome: unit(i), cep: "01000-000", endereco: say(140), chegada: say(140) }));
const tickets = () => many(300, (i) => ({ id: 1000 + i, tipo: i % 2 ? "problema" : "suporte", assunto: "Pagamento", texto: say(500), onde: "", data: today() }));
const worker = () => ({
  apelido: LONG.slice(0, 30), email: MAIL, endereco: say(140), enderecoPartes: { rua: say(120), numero: "123456789 AB", complemento: say(60), bairro: say(80), cidade: say(80), uf: "SP" }, cep: "01000-000", contatoNome: LONG.slice(0, 50), contatoTelefone: "(11) 90000-0000", pix: MAIL, pixTipo: "email", bio: say(300), meta: MAX, chamados: tickets(),
  transporte: "onibus", experiencias: ["Atendimento", "Supermercado", "Restaurante", "Limpeza", "Estoque", "Vendas", "Eventos", "Entregas"],
  gastos: many(300, (i) => ({ id: `g${i}`, tipo: ["Transporte", "Alimentação", "Uniforme", "Celular", "Outro"][i % 5], valor: i ? 12.5 : MAX, data: addDays(today(), -(i % 60)), nota: say(40) })), bloqueados: many(60, (i) => addDays(today(), 20 + i * 2)),
});
const company = () => ({
  nome: STORE, razao: LONG, sobre: say(160), email: MAIL, emailFatura: MAIL, pedido: "X".repeat(30), unidades: UNITS, chamados: tickets(), quem: "g1",
  gestores: [{ id: "g1", nome: LONG.slice(0, 50), email: MAIL, papel: "dono", unidade: "" }, ...many(49, (i) => ({ id: `g${i + 2}`, nome: `Gerente ${LONG.slice(0, 42)}`, email: `gerente${i}@exemplo.com`, papel: "gerente", unidade: unit(i) }))],
});

const ROLES = ["caixa", "reposicao", "limpeza", "estoque", "pedidos", "hortifruti", "padaria", "atendimento"];
function fill(d) {
  const day = (n) => addDays(today(), n), note = say(280), place = say(140), name = LONG;
  const model = d.missions.find((m) => m.company === "modelo" && !m.canceled);
  const crew = (n, status, extra) => many(n, (i) => ({ id: `x${i}`, name: i % 2 ? name : `Maria Aparecida dos Santos Albuquerque ${i}`, status, hoursOk: false, rating: 0, ...extra }));
  const me = (status, extra) => ({ id: ME, name, status, hoursOk: false, rating: 0, ...extra });
  const mission = (i, extra) => ({ ...model, id: `n${i}`, role: ROLES[i % ROLES.length], place: STORE, unit: unit(i % 50), address: place, notes: note, perks: ["refeicao", "lanche", "transporte", "estacionamento", "armario", "uniforme"], people: [], start: 7 + (i % 12), hours: 8, seats: 20, by: name, batch: `n${i}`, canceled: false, settled: false, taxa: FIRST_RULES.COMPANY_FEE, needs: { rating: 4.5, trainings: ["caixa", "atendimento"], seal: "" }, km: 999.9, ...extra });
  const size = (i) => (i < 10 ? 20 : 3); // equipe cheia só nas primeiras: cabe no espaço do navegador
  const gain = (i, back) => ({ id: `g${back}-${i}`, role: ROLES[i % ROLES.length], place: STORE, date: day(-back), pay: i ? 144 : MAX });
  const friday = ((5 - parse(today()).getDay() + 7) % 7) || 7;
  return {
    pause: null, holds: [],
    worker: { ...d.worker, name, rating: 5, done: 99999, trainings: ROLES },
    missions: [
      ...many(300, (i) => mission(i, { company: "outra", date: day(1 + (i % 14)), rate: i ? 18 : 99999.99, bonus: i % 5 ? 0 : 20, needs: i % 3 ? null : { rating: 4.5, trainings: ["caixa"], seal: "" }, people: i > 5 ? [] : [me("reservada")] })),
      ...many(300, (i) => mission(300 + i, { date: day(i % 15), start: i % 15 ? 7 + (i % 12) : 8, prepaid: true, people: crew(size(i), i % 15 ? "confirmada" : "presente", { in: 8 }) })),
      ...many(300, (i) => mission(600 + i, { date: day(-1 - (i % 40)), prepaid: true, settled: true, people: [me("finalizada", { hoursOk: i % 3 > 0, rating: 5, ratingText: note, storeRating: 5, storeText: note, in: 8, out: 16 }), ...crew(size(i) - 1, "finalizada", { hoursOk: i % 3 > 0, rating: 5, in: 8, out: 16 })] })),
    ],
    company: {
      ...d.company, name: STORE, units: UNITS.map((u) => u.nome), favorites: many(20, (i) => `x${i}`), blocked: [], wallet: Object.fromEntries(UNITS.map((u, i) => [u.id, i ? 1500 : MAX])),
      moves: many(300, (i) => ({ id: `mv${i}`, unit: unit(i % 50), kind: ["recarga", "estorno", "ajuste", "missao"][i % 4], value: (i % 4 === 3 ? -1 : 1) * (i ? 1440 : MAX), by: name, at: `${day(-1 - (i % 30))}T10:05`, text: ["Pix", "Missão cancelada", "Acerto da recarga", "Reposição"][i % 4], detail: place })),
    },
    events: many(300, (i) => ({ id: `ev${i}`, to: i % 2 ? "voce" : "empresa", title: `${name} vai se atrasar`, text: note, at: `${day(-(i % 9))}T09:${String(i % 60).padStart(2, "0")}` })),
    next: { ...d.next, items: many(60, (i) => ({ ...gain(i, 1 + (i % 5)), id: `p${i}` })) },
    paid: many(120, (w) => { const back = 7 * (120 - w) - friday; return { date: day(-back), items: many(5, (i) => gain(w === 119 ? i : i + 1, back + 1 + i)) }; }),
  };
}

const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
export const hasMany = () => !!kept();
export function demoMany(on) {
  const before = kept(), pick = (s, keys) => Object.fromEntries(Object.keys(keys).map((k) => [k, s[k]]));
  if (on === !!before) return;
  if (on) {
    const [w, c] = [worker(), company()];
    localStorage.setItem(KEY, JSON.stringify([pick(workerStore.get(), w), pick(companyStore.get(), c)]));
    resetDemo(); workerStore.save(w); companyStore.save(c); editData(fill);
  } else {
    localStorage.removeItem(KEY);
    workerStore.save(before[0]); companyStore.save(before[1]); resetDemo();
  }
}
