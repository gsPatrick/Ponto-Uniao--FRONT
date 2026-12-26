/**
 * Responde pela API na tela, sem ela no ar: node test/navegador.mjs --com-api respostas/arquivo.spec.js
 *
 *   const api = await fingirApi(page, "autonomo");                 a conta comum, gravada da API de verdade
 *   api.base((b) => { b.missions = []; });                         muda o retrato; vale na próxima leitura
 *   api.quando("PUT /autonomo/pix", recusa("senha-incorreta"));    o que responder a um pedido
 *   api.quando("GET /empresa/faturas/:id", { corpo: {...} });      :id vale qualquer valor
 *   api.pedidos("PUT /autonomo/pix")                               o que a tela mandou: [{ corpo, cabecalhos }]
 *
 * Respostas prontas: recusa(código), SEM_REDE, demora(ms, resposta), VAZIA, NAO_E_JSON, TODAS (uma de cada, para percorrer).
 * Estragos no retrato: semCampo, nulo, listasVazias, enorme, desconhecida. semPerdidos() reprova pedido sem resposta combinada.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AGORA, cru, expect } from "./tela.js";
import { FALHA_DE_FORA } from "./telas-do-site.js";

// Sem import.meta: o Playwright carrega este arquivo como CommonJS, e ele nem abriria.
const ler = (nome) => JSON.parse(readFileSync(join(process.cwd(), "test/apoio/respostas", `${nome}.json`), "utf8"));
/** Situação e texto de cada recusa que vale para qualquer pedido. As de cada endpoint entram na chamada: recusa("sem-saldo", 422, "Falta saldo."). */
const RECUSAS = {
  "dado-invalido": [400, "Confira os dados."], "nao-entrou": [401, "Entre de novo para continuar."], "senha-incorreta": [422, "Senha incorreta."], origem: [403, "Pedido recusado."], "sem-permissao": [403, "Você não tem acesso a isto."],
  "conta-desativada": [403, "Sua conta está desativada."], "nao-existe": [404, "Não encontramos isto."], conflito: [409, "Isto mudou enquanto você via a tela."], "em-andamento": [409, "Este pedido já está em andamento."], venceu: [410, "O prazo terminou."],
  "nao-permitido": [422, "Agora não dá para fazer isto."], "muitas-tentativas": [429, "Muitas tentativas. Espere um pouco."], interno: [500, "Algo deu errado do nosso lado."], "fora-do-ar": [503, "Voltamos em instantes."],
};
export function recusa(code, status = RECUSAS[code]?.[0] ?? 422, message = RECUSAS[code]?.[1] ?? "Não deu certo.", extra = {}) {
  return { status, corpo: { error: code, message, ...extra }, ...(status === 429 && { cabecalhos: { "Retry-After": "2" } }) };
}
export const SEM_REDE = { semRede: true };
export const VAZIA = { status: 200, bruto: "" };
export const NAO_E_JSON = { status: 200, bruto: "<html><title>Entre na rede</title></html>", tipo: "text/html" };
export const demora = (ms, resposta = {}) => ({ ...resposta, demora: ms });
/** Uma de cada: for (const [nome, resposta] of Object.entries(TODAS)). */
export const TODAS = { ...Object.fromEntries(Object.keys(RECUSAS).map((c) => [c, recusa(c)])), "código novo": recusa("codigo-que-a-tela-nao-conhece", 418, "Um motivo novo."), "erro sem corpo": { status: 502, bruto: "" }, "erro em HTML": { status: 502, bruto: "<html>Bad gateway</html>", tipo: "text/html" }, "sem rede": SEM_REDE, vazia: VAZIA, "não é JSON": NAO_E_JSON };

/** O `test` destes arquivos: relógio parado e nenhum erro da página. A falha combinada de um pedido o navegador escreve no console, e essa não conta. */
export const test = cru.extend({
  page: async ({ page }, usar) => {
    const erros = [], combinada = (m) => /^Failed to load resource/.test(m.text()) && (m.location().url ?? "").includes("/api/v1/");
    page.on("pageerror", (e) => erros.push(e.message));
    page.on("console", (m) => { if (m.type() === "error" && !combinada(m) && !FALHA_DE_FORA.test(m.text())) erros.push(m.text().slice(0, 400)); });
    await page.clock.install({ time: new Date(AGORA) });
    await usar(page);
    expect(erros, "a página deu erro").toEqual([]);
  },
});

/* Estragos: recebem o caminho ("settings.pix", "missions.0.notes", "missions.*.people") e devolvem o que passar para api.base(). */
const noCaminho = (caminho, fazer) => (raiz) => {
  const chaves = caminho.split("."), fim = chaves.pop();
  const donos = chaves.reduce((l, k) => l.flatMap((o) => (k === "*" ? Object.values(o ?? {}) : [o?.[k]])).filter(Boolean), [raiz]);
  for (const o of donos) for (const k of fim === "*" ? Object.keys(o) : [fim]) fazer(o, k);
};
export const semCampo = (caminho) => noCaminho(caminho, (o, k) => { delete o[k]; });
export const nulo = (caminho) => noCaminho(caminho, (o, k) => { o[k] = null; });
export const enorme = (caminho, n = 600) => noCaminho(caminho, (o, k) => { o[k] = "Textomuitocomprido sem fim ".repeat(n).slice(0, n); });
export const desconhecida = (caminho, valor = "situacao-nova") => noCaminho(caminho, (o, k) => { o[k] = valor; });
/** Toda lista do retrato, em qualquer nível. */
export const listasVazias = (raiz) => { for (const [k, v] of Object.entries(raiz ?? {})) if (Array.isArray(v)) raiz[k] = []; else if (v && typeof v === "object") listasVazias(v); };
/** Cada caminho do retrato, para estragar um por vez: caminhos(api.agora()). Da lista, só o primeiro item. */
export function caminhos(v, antes = "") {
  if (!v || typeof v !== "object") return [];
  return (Array.isArray(v) ? [["0", v[0]]] : Object.entries(v)).filter(([, x]) => x !== undefined).flatMap(([k, x]) => [`${antes}${k}`, ...caminhos(x, `${antes}${k}.`)]);
}

const igual = (feitio, caminho) => new RegExp(`^${feitio.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/:\w+/g, "[^/ ]+")}$`).test(caminho);
/** dentro: false para as telas de fora (entrar, cadastro, site): sem sessão e sem base. */
export async function fingirApi(page, area = "autonomo", { dentro = true } = {}) {
  const base = area === "admin" ? null : ler(area), combinados = new Map(), feitos = [], perdidos = [];
  const quando = (pedido, resposta) => { combinados.set(pedido, resposta); };
  quando("GET /config", { corpo: ler("config") });
  quando("POST /acesso/sair", { status: 204 });
  quando("GET /eventos", { status: 503, corpo: { error: "fora-do-ar", message: "" } }); // sem canal ao vivo: a tela pergunta
  if (dentro && base) {
    let volta = 0;
    // `versao` nova a cada leitura: a tela sempre redesenha com o que o teste mudou.
    quando(`GET /${area}/base`, () => ({ corpo: { ...base, partes: undefined, versao: `teste-${volta += 1}` } }));
    quando("GET /regras", { corpo: ler(`regras-${area}`) });
    quando("GET /regras/:versao", { corpo: ler(`regras-${area}`) });
  }
  if (dentro) await page.addInitScript((a) => { if (!sessionStorage.getItem("teste.entrou")) { sessionStorage.setItem("teste.entrou", "1"); localStorage.setItem(`ponto.sessao.${a}`, "1"); } }, area);
  await page.route("**/api/v1/**", async (rota) => {
    const r = rota.request(), u = new URL(r.url()), pedido = `${r.method()} ${u.pathname.replace("/api/v1", "")}`;
    const achado = combinados.has(pedido) ? pedido : [...combinados.keys()].find((k) => igual(k, pedido));
    let corpo = null; try { corpo = r.postDataJSON(); } catch { corpo = r.postDataBuffer(); }
    const feito = { pedido, corpo, busca: Object.fromEntries(u.searchParams), cabecalhos: r.headers() };
    feitos.push(feito);
    if (!achado) { perdidos.push(pedido); return rota.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "nao-existe", message: "Não existe." }) }); }
    let resposta = combinados.get(achado);
    if (typeof resposta === "function") resposta = await resposta(feito);
    if (resposta.demora) await new Promise((ok) => { setTimeout(ok, resposta.demora); });
    if (resposta.semRede) return rota.abort("internetdisconnected").catch(() => {});
    return rota.fulfill({ status: resposta.status ?? 200, headers: resposta.cabecalhos, contentType: resposta.tipo ?? "application/json", body: resposta.status === 204 ? "" : resposta.bruto ?? JSON.stringify(resposta.corpo ?? {}) }).catch(() => {}); // a página já fechou
  });
  return {
    quando, base: (mudar) => { mudar(base); }, agora: () => structuredClone(base),
    pedidos: (feitio) => feitos.filter((f) => !feitio || igual(feitio, f.pedido)),
    /** No fim do teste: a tela pediu algo que ninguém combinou? */
    semPerdidos: () => expect(perdidos, "a tela pediu à API algo sem resposta combinada").toEqual([]),
  };
}
