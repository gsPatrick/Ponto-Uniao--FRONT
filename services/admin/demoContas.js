/** Quem são as pessoas e as empresas de exemplo do admin. Pix, filas e fichas usam os mesmos ids: p<n> é uma pessoa, e<n> é uma empresa. Com a API, este arquivo sai. */
import { face } from "@/lib/faces";
import { LIVE } from "@/lib/api";
import { addDays, known, role, today } from "@/lib/missions";
import { personName, shopName } from "@/services/admin/demo";

const DAY = 864e5;
export const JOBS = [["caixa", "Operador de caixa"], ["reposicao", "Reposição"], ["limpeza", "Limpeza"], ["acougue", "Açougue"], ["padaria", "Padaria"], ["estoque", "Estoque"]];
/** Com a API, o nome é o do painel. */
export const jobName = (id) => (LIVE && known(id) ? role(id).name : JOBS.find(([x]) => x === id)?.[1] || id);
const CITY = ["São Paulo, SP", "Osasco, SP", "Guarulhos, SP", "Santo André, SP"], ROAD = ["Rua das Flores", "Rua do Comércio", "Avenida Central", "Rua da Escola"], AREA = ["Mercado", "Padaria", "Hortifrúti", "Atacado", "Mercearia", "Empório"];
const plain = (t) => t.toLowerCase().normalize("NFD").replace(/[^a-z]/g, ""), at = (s, days) => new Date(s.em - days * DAY).toISOString();
export const numberOf = (id) => Number(String(id).slice(1));
export const cpfOf = (n) => `000.000.${String(100 + (n % 900))}-00`, phoneOf = (n) => `(11) 90000-${String(1000 + n).slice(-4)}`, addressOf = (n) => `${ROAD[n % 4]}, ${100 + n}, Centro, ${CITY[n % 4]}`;
const emailOf = (nome, n) => `${plain(nome.split(" ")[0])}${n}@exemplo.com`;
/** A mesma chave que a página de Pix mostra: [tipo, chave inteira]. */
export const keyOf = (n, nome) => (n % 3 === 0 ? ["email", emailOf(nome, n)] : n % 3 === 1 ? ["telefone", phoneOf(n)] : ["cpf", cpfOf(n)]);

export function personAt(n, s) {
  const many = s.volume === "muitos", nome = personName(n, many), fresh = s.volume === "poucos", done = fresh ? n % 2 : (n * 7) % 64;
  return { id: `p${n}`, n, area: "autonomo", nome, foto: n % 4 === 1 ? face(nome) : "", email: emailOf(nome, n), celular: phoneOf(n), cidade: CITY[n % 4], camisetaEm: fresh ? null : at(s, 2 + n % 5), criadoEm: at(s, fresh ? 3 + n : 6 + (n * 11) % 300),
    situacao: !fresh && n % 37 === 21 ? "desativada" : "ativa", motivo: !fresh && n % 37 === 21 ? "A pessoa pediu uma pausa" : "", saidaPedidaEm: !fresh && n % 97 === 40 ? at(s, 2) : null,
    funcoes: [JOBS[n % 6][0], ...(n % 3 ? [] : [JOBS[(n + 2) % 6][0]])], missoesFeitas: done, nota: done ? 4 + ((n * 3) % 11) / 10 : null };
}
export function shopAt(n, s) {
  const many = s.volume === "muitos", nome = shopName(n, many), fresh = s.volume === "poucos", resp = personName(n * 5 + 61, false), base = plain(nome).slice(0, 14);
  const blocked = !fresh && n % 9 === 7, proxy = n % 6 === 3;
  return { id: `e${n}`, n, area: "empresa", nome, razao: `${nome} Comércio de Alimentos Ltda.`, cnpj: `00.000.${String(100 + (n % 900))}/0001-${String(10 + (n % 90))}`, email: `contato@${base}${n}.exemplo.com`, telefone: `(11) 4000-${String(1000 + n).slice(-4)}`, responsavel: resp, tipo: AREA[n % 6], cidade: CITY[n % 4], criadoEm: at(s, fresh ? 6 : 10 + (n * 13) % 300),
    situacao: blocked ? "bloqueada" : !fresh && n % 23 === 18 ? "desativada" : "ativa", origem: blocked ? "equipe" : null, motivo: blocked ? "Endereço da loja em análise" : !fresh && n % 23 === 18 ? "A empresa parou de responder" : "", saidaPedidaEm: null, bloqueioGuardado: null,
    unidades: (many && n === 0 ? Array.from({ length: 50 }, (_, i) => `Unidade ${i + 1}`) : n % 3 === 1 ? ["Centro"] : ["Centro", "Vila Nova"]).map((name, i) => ({ id: `e${n}-u${i}`, name, endereco: addressOf(n + i * 7) })),
    gestores: [{ id: `g${n}-0`, nome: resp, email: `${plain(resp.split(" ")[0])}@${base}${n}.exemplo.com`, papel: "Responsável", vinculo: proxy ? "procurador" : "socio" }, ...(n % 2 ? [] : [{ id: `g${n}-1`, nome: personName(n * 5 + 74, many), email: `gerente@${base}${n}.exemplo.com`, papel: "Gerente", vinculo: "convidado" }])] };
}
/** As missões que a pessoa tem marcadas. agora: já começou, e só a loja resolve. */
export function bookingsAt(n, s) {
  if (s.volume === "poucos" || n % 37 === 21) return { agora: [], futuras: [] };
  const many = s.volume === "muitos", count = many && n % 5 === 0 ? 14 : n % 4, make = (k, date) => ({ id: `r${n}-${k}`, conta: `p${n}`, role: jobName(JOBS[(n + k) % 6][0]), place: shopName((n + k) % 6, many), unit: k % 2 ? "Vila Nova" : "Centro", date, start: 8 + (k % 4), hours: 4 + (k % 3), confirmou: k === 0, phone: `(11) 4000-${1000 + ((n + k) % 6)}` });
  return { agora: n % 9 === 7 ? [make(90, today())] : [], futuras: Array.from({ length: count }, (_, k) => make(k, addDays(today(), 1 + k))) };
}
