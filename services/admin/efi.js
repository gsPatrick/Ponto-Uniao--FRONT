/**
 * O dia a dia da conta Efí: o dinheiro que está lá, os Pix que esperam, a comissão e o saldo antigo. Rotas: /gateway e /dinheiro/problemas, em services/live/acoes/admin-efi.js.
 * Só o dono lê. Na DEMONSTRAÇÃO, os números saem do volume escolhido em Simular, nada sai deste aparelho, e a Efí nunca é chamada.
 */
import { addDays, today } from "@/lib/missions";
import { shopName } from "@/services/admin/demo";
import { pixNow } from "@/services/admin/pix";
import { adminNow, fail, live, record } from "@/services/admin/store";
import { link, linkRead } from "@/services/live/ligar";
import { rulesNow } from "@/services/rules";

const WRONG = "errada123", HOUR = 3600000;
const check = (senha) => { if (!senha) fail("pede-senha", "Digite a sua senha."); if (senha === WRONG) fail("senha-incorreta", "Senha incorreta."); };
const wait = () => new Promise((r) => setTimeout(r, 500));
/** volume: [na conta, das empresas e pessoas, comissão, saldo antigo, empresas dele, parados, voltaram, problemas, comissões, contestado, preso pela Justiça]. */
const MIX = { poucos: [620, 480, 38, 0, 0, 0, 0, 0, 1, 0, 0], comum: [21450, 14980.5, 1215.4, 3200, 6, 3, 1, 3, 6, 216, 0], muitos: [1284300.75, 1310940.2, 98420.15, 214800.9, 180, 48, 12, 34, 30, 8640.5, 12000] };
const PROBLEMS = [["pix-em-dobro", { centavos: 21600 }], ["recarga-de-encerrada", { centavos: 20000 }], ["sem-dono", { tipo: "cobranca", centavos: 15000 }], ["valor-diferente", { esperado: 50000, veio: 45000 }], ["recarga-devolvida", { voltou: 30000 }], ["pix-sem-chave", {}], ["devolucao-sem-dono", {}]];
const cents = (n) => Math.round(n * 100) / 100;
const accountDemo = live((s) => {
  const m = MIX[s.volume], mine = s.mudou.efi?.conta || {};
  if (!m) return { pronta: true, usada: false };
  const stopped = m[5] > 0 && !mine.tentou, at = new Date(s.em - 5 * HOUR).toISOString();
  return {
    pronta: true, usada: true, ligado: rulesNow().values.MONEY_MODE === "automatico", exemplo: true, reserva: mine.reserva ?? 50, mine,
    saida: { parada: stopped, desde: stopped ? at : null, motivo: stopped ? "A Efí recusou Pix de duas pessoas seguidas. Pode ser o limite do dia ou o saldo da conta." : "", tentaEm: stopped ? new Date(s.em + HOUR).toISOString() : null, esperam: [stopped && { motivo: "limite", quantos: m[5], total: m[5] * 186.4, desde: at }, m[5] > 0 && { motivo: "chave", quantos: 1, total: 172, desde: at }].filter(Boolean) },
  };
});
const raw = () => [accountDemo(), MIX[adminNow().volume] ?? MIX.poucos];
/** { pronta: já chegou, usada: há dados valendo, ligado, reserva, saida }. */
export const efiNow = linkRead("efiNow", accountDemo, () => ({ pronta: false, usada: false }));
async function checkDemo() {
  await wait(); const [a, m] = raw(), naConta = cents(m[0] - (a.mine.pediu ? m[2] : 0)), devido = cents(m[1] + (a.mine.passou ? m[3] : 0)), comissao = a.mine.pediu ? 0 : m[2];
  const bloqueado = { total: m[9] + m[10], contestacao: m[9], judicial: m[10] }, sobra = Math.max(0, cents(naConta - bloqueado.total - devido - a.reserva));
  return { naConta, bloqueado, devido, emVoo: 0, reserva: a.reserva, comissao, falta: Math.max(0, cents(devido - naConta)), sobra, aMais: Math.max(0, cents(sobra - comissao)), devolucoes: returnedDemo().length, cobre: naConta >= devido, conferidaEm: new Date().toISOString() };
}
async function oldDemo() {
  await wait(); const [a, m] = raw(), x = await checkDemo(), total = a.mine.passou ? 0 : m[3];
  return { total, unidades: total ? m[4] : 0, empresas: total ? m[4] : 0, livreNaConta: x.aMais, falta: Math.max(0, cents(total - x.aMais)), cobre: x.aMais >= total };
}
const mark = (acao, nome, patch, centavos) => record("efi", `gateway.${acao}`, [{ id: "conta", nome, patch, centavos }]);
async function passDemo({ senha, total }) { check(senha); const x = await oldDemo(); if (x.falta) fail("falta-na-conta", "Mande antes o dinheiro para a conta da Efí."); mark("passagem", "Saldo antigo", { passou: true }, Math.round(total * 100)); }
async function askDemo({ senha }) {
  check(senha); const x = await checkDemo();
  if (x.comissao <= 0) return { feita: false, porque: "A comissão desta semana já foi separada." };
  if (x.devolucoes) return { feita: false, porque: "Há Pix devolvido para a equipe registrar." };
  if (x.sobra <= 0) return { feita: false, porque: "O dinheiro na conta não sobra depois de cobrir empresas, pessoas e reserva." };
  mark("comissao", "Comissão da semana", { pediu: true }, Math.round(x.comissao * 100)); return { feita: true };
}
async function retryDemo() { await wait(); mark("saida", "Pix pela Efí", { tentou: true }); }
async function reserveDemo({ senha, reserva }) { await wait(); check(senha); mark("reserva", "Reserva", { reserva }); }
const sharesDemo = live((s) => {
  const m = MIX[s.volume], n = m?.[8] ?? 0, asked = s.mudou.efi?.conta?.pediu;
  return { pronta: true, itens: [...(asked ? [{ id: "agora", semana: today(), valor: m[2], situacao: "enviando", motivo: "", pagoEm: null }] : []), ...Array.from({ length: n }, (_, i) => ({ id: `c${i}`, semana: addDays(today(), -7 * (i + 1)), valor: cents(m[2] * (0.7 + ((i * 7) % 5) / 10)), situacao: i === 2 ? "falhou" : "pago", motivo: i === 2 ? "A Efí recusou. O sistema tenta de novo no dia seguinte." : "", pagoEm: i === 2 ? null : `${addDays(today(), -7 * (i + 1))}T10:00:00` }))] };
});
const returnedDemo = live((s) => pixNow().filter((p) => p.era === "pago").slice(0, MIX[s.volume]?.[6] ?? 0).filter((p) => s.mudou.pix?.[p.id]?.voltou === undefined).map((p, i) => ({ id: p.id, nome: p.nome, foto: p.foto, total: p.total, desde: new Date(s.em - (4 + i * 20) * HOUR).toISOString() })));
const problemsDemo = live((s) => { const done = s.mudou.efi || {}; return Array.from({ length: MIX[s.volume]?.[7] ?? 0 }, (_, i) => { const [tipo, detalhe] = PROBLEMS[i % PROBLEMS.length]; return { id: `e${i}`, tipo, detalhe, quem: tipo === "valor-diferente" ? shopName(i, s.volume === "muitos") : "", em: new Date(s.em - (6 + i * 9) * HOUR).toISOString() }; }).filter((p) => !done[p.id]?.feito); });
async function solveDemo(id) { record("efi", "gateway.problema", [{ id, nome: "Aviso da Efí", patch: { feito: "resolvido" } }]); }
/** As últimas 30 comissões: { pronta, itens: [{ id, semana, valor, situacao, motivo, pagoEm }] }. */
export const sharesNow = linkRead("sharesNow", sharesDemo, () => ({ pronta: false, itens: [] }));
/** Os Pix que a Efí disse que voltaram, sem dizer quanto. A equipe registra na página de Pix. */
export const returnedNow = linkRead("returnedNow", returnedDemo, () => []);
export const efiProblemsNow = linkRead("efiProblemsNow", problemsDemo, () => []);
/** Leem a Efí na hora: por isso são ação, e não leitura que se repete sozinha. */
export const checkEfi = link("checkEfi", checkDemo), oldBalance = link("oldBalance", oldDemo);
export const passOld = link("passOld", passDemo), askShare = link("askShare", askDemo), retryOut = link("retryOut", retryDemo), setReserve = link("setReserve", reserveDemo), solveEfiProblem = link("solveEfiProblem", solveDemo);
