/**
 * Os textos que a equipe escreve: dúvidas, termos, trabalho por conta própria e privacidade.
 * {nome} vira o valor da regra de hoje. Nome errado, ou chave aberta sem fechar, é acusado antes de salvar.
 */
import { frases, preencher } from "@/lib/regras-texto/frases";
import CONTA from "@/lib/regras-texto/textos/conta-propria";
import DUVIDAS from "@/lib/regras-texto/textos/duvidas";
import { DATA, VERSAO } from "@/lib/regras-texto/textos/meta";
import PRIVACIDADE from "@/lib/regras-texto/textos/privacidade";
import TERMOS from "@/lib/regras-texto/textos/termos";

/** company: lido só pela empresa, a única que pode ler a taxa. law: publicar pede novo aceite. */
export const TEXTS = [
  { id: "trabalhar", name: "Dúvidas de quem trabalha" }, { id: "empresa", name: "Dúvidas da empresa", company: true },
  { id: "termos", name: "Termos de uso", law: true }, { id: "conta-propria", name: "Trabalho por conta própria", law: true }, { id: "privacidade", name: "Privacidade", law: true },
];
export const FIRST_TEXTS = { ...DUVIDAS, termos: TERMOS, "conta-propria": CONTA, privacidade: PRIVACIDADE, versao: VERSAO, data: DATA };
/** Os mesmos tamanhos da API. */
export const SIZE = { q: 160, a: 600, title: 100, paragraph: 3000, item: 1000, list: 30, change: [80, 300] };

const NAMES = {
  confirmar_entre: "Quando confirmar", confirmar_de: "Confirmação abre", confirmar_ate: "Confirmação fecha", sem_confirmar: "Quem não confirma", cancelar_ate: "Até quando cancelar",
  faltas: "Suspensão por falta", faltas_janela: "Faltas que contam", tolerancia: "Diferença nas horas", hora_extra: "Máximo de hora extra", reservar_dias: "Reserva com antecedência",
  seguidas: "Missões seguidas", repasse: "Repasse, com toda ou todo", repasse_dia: "Dia do repasse", antecipar: "Taxa da antecipação", pagar: "Como a empresa paga", recarga_min: "Recarga mínima", taxa: "Taxa da empresa",
};
/** A taxa da empresa nunca entra no que o autônomo lê: fora do texto dela, a chave nem existe. */
export function phrases(values, company) { const { COMPANY_FEE, ...rest } = values; return frases(company ? values : rest); }
export const keysOf = (values, company) => Object.entries(phrases(values, company)).map(([id, value]) => ({ id, name: NAMES[id] || id, value }));
export const fillText = (text, values, company) => preencher(text, phrases(values, company));
const flat = (v) => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(flat) : []);
/** O que ficaria à vista entre chaves, como a pessoa escreveu. known: nomes que existem. */
export function wrongKeys(text, known) {
  const out = flat(text).flatMap((t) => t.replace(/\{([a-z_]+)\}/g, (all, k) => (known.includes(k) ? "" : all)).match(/\{[^{}]*\}?|[^\s{}]*\}/g) || []);
  return [...new Set(out)];
}
/** O nome certo mais parecido, para sugerir. */
export function guess(bad, known) {
  const clean = bad.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\s-]+/g, "_").replace(/[^a-z_]/g, "").replace(/^_+|_+$/g, "");
  if (!clean) return "";
  const far = (a, b) => { let row = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) row = row.reduce((l, up, j) => [...l, j ? Math.min(up + 1, l[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])) : i], []); return row.at(-1); };
  const [best] = known.map((k) => [far(clean, k), k]).sort((a, b) => a[0] - b[0]);
  return best && best[0] <= Math.max(2, best[1].length / 3) ? best[1] : "";
}
/** Partes que o advogado ainda precisa preencher: [[assim]]. */
export const gapsIn = (text) => flat(text).flatMap((t) => t.match(/\[\[.*?\]\]/g) || []);

/** Parágrafos separados por uma linha vazia; linha que começa com "- " é item de lista. */
export const toBox = (body) => body.map((p) => (Array.isArray(p) ? p.map((i) => `- ${i}`).join("\n") : p)).join("\n\n");
export function fromBox(box) {
  const out = [];
  let list = null;
  for (const raw of box.split("\n")) {
    const line = raw.trim();
    if (/^- ?/.test(line)) { const item = line.replace(/^- ?/, "").trim(); if (!item) continue; if (!list) out.push(list = []); list.push(item); continue; }
    list = null;
    if (line) out.push(line);
  }
  return out;
}
/** "0.2" vira "0.3". */
export const nextVersion = (v) => { const [a, b] = v.split(".").map(Number); return `${a}.${b + 1}`; };
const LAW = TEXTS.filter((t) => t.law).map((t) => t.id);
/** O que a equipe trocou por cima do que veio no código. rascunho: ["termos:conta"], ainda sem publicar. */
export function textsOf(changed = {}) {
  const base = { ...FIRST_TEXTS, ...changed, ...changed.publicado }, drafts = changed.rascunhos || {};
  const docs = LAW.map((id) => {
    const sum = drafts[`${id}:resumo`];
    return [id, { ...base[id], ...(sum && { lead: sum.body[0], summary: sum.body.slice(1).flat() }), sections: base[id].sections.map((s) => ({ ...s, ...drafts[`${id}:${s.id}`] })) }];
  });
  return { ...base, ...Object.fromEntries(docs), rascunho: Object.keys(drafts) };
}
/** As partes de um documento, com o resumo na frente. */
export const partsOf = (doc) => [{ id: "resumo", title: "Resumo", body: [doc.lead, doc.summary] }, ...doc.sections];
/**
 * Textos que a equipe reescreveu com o número à mão: o original citava a regra que mudou, e o de agora não cita mais.
 * É só um lembrete. A frase pode ter saído de propósito.
 */
export function toCheck(textos, before, after) {
  const cites = (text, k) => flat(text).some((t) => t.includes(`{${k}}`));
  return TEXTS.filter(({ id, company }) => {
    const old = phrases(before, company), now = phrases(after, company);
    return Object.keys(now).some((k) => now[k] !== old[k] && cites(FIRST_TEXTS[id], k) && !cites(textos[id], k));
  });
}
