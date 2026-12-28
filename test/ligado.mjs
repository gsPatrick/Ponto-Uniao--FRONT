/**
 * Front e API juntos, de verdade, em portas e banco só da frente, com contas prontas nos três volumes.
 *   FRENTE=f2 node test/ligado.mjs                      sobe, mostra os endereços e fica até o Ctrl+C
 *   FRENTE=f2 node test/ligado.mjs ligado/ganhos.spec.js   sobe, roda os arquivos e encerra
 *   ... --seguir     salvar no front atualiza o site já aberto. Mudou a API? Suba de novo
 *   ... --gravar     grava em test/apoio/respostas o que a API responde, para apoio/api-de-mentira.js, e encerra
 * Portas: 99N0 o site, 99N1 a API, 99N2 o apoio dos testes (N é o número da frente). Banco: ponto_uniao_fN_ligado_test, refeito a cada subida.
 * Senha de todas as contas: senha-de-teste-1. A lista está em Ponto-Uniao--API/test/ligado/contas.js.
 */
import { spawn } from "node:child_process";
import { createECDH } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, statSync, watch, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { abrirRodada, conferirEspaco } from "./apoio/rodada.mjs";
import { portaLivre, subirSite } from "./apoio/site-parado.mjs";

const RAIZ = fileURLToPath(new URL("../", import.meta.url)), API = process.env.API_PASTA || fileURLToPath(new URL("../../Ponto-Uniao--API/", import.meta.url));
const args = process.argv.slice(2), seguir = args.includes("--seguir"), gravar = args.includes("--gravar"), arquivos = args.filter((a) => !["--seguir", "--gravar"].includes(a));
const frente = process.env.FRENTE || "", n = Number(frente.match(/^f([1-9])$/)?.[1]);
if (!n) { console.error("Diga a frente: FRENTE=f1 node test/ligado.mjs (de f1 a f9)."); process.exit(1); }
const [SITE, PORTA_API, APOIO] = [0, 1, 2].map((x) => 9900 + n * 10 + x), BANCO = `postgres://localhost:5432/ponto_uniao_${frente}_ligado_test`;
conferirEspaco();
for (const p of [SITE, PORTA_API, APOIO]) if (!(await portaLivre(p))) { console.error(`A porta ${p} está ocupada: o teste ligado da ${frente} já está no ar?`); process.exit(1); }

const rodada = abrirRodada();
let api, site, teste, saindo;
/** Encerra só o que este comando abriu. */
const sair = (codigo) => (saindo ??= (async () => {
  teste?.kill("SIGTERM"); await site?.fechar();
  if (api && api.exitCode === null) await new Promise((r) => { api.once("exit", r); api.kill("SIGTERM"); setTimeout(() => api.kill("SIGKILL"), 8000).unref(); });
  rodada.fechar({ esperados: ["copia", "arquivos", "node-compile-cache"] });
  process.exit(codigo);
})());
process.on("SIGINT", () => sair(130)).on("SIGTERM", () => sair(143));

try {
  const arquivosDaApi = join(rodada.pasta, "arquivos"); mkdirSync(arquivosDaApi);
  // A API roda em NODE_ENV=test: lê .env.test, nunca o .env, e não fala com serviço de fora.
  const par = createECDH("prime256v1"), VAPID = { VAPID_PUBLICA: par.generateKeys("base64url"), VAPID_PRIVADA: par.getPrivateKey("base64url"), VAPID_CONTATO: "mailto:contato@exemplo.com" }; // avisos no aparelho: um par só desta subida
  api = spawn(process.execPath, ["test/ligado/api.js"], { cwd: API, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ...rodada.env, ...VAPID, NODE_ENV: "test", CEP_DE_VERDADE: seguir ? "sim" : "", PORT: String(PORTA_API), APOIO_PORTA: String(APOIO), DATABASE_URL: BANCO, ARQUIVOS_MODO: "local", ARQUIVOS_PASTA: arquivosDaApi, WEB_ORIGENS: `http://localhost:${SITE}`, PAGAMENTOS_MODO: "manual", LOG_NIVEL: "error" } });
  let dito = "";
  const pronta = new Promise((ok, erro) => { api.stdout.on("data", (t) => { dito += t; if (/API pronta/.test(dito)) ok(); }); api.on("exit", () => erro(new Error(`A API não subiu:\n${dito.slice(-3000)}`))); });
  api.stderr.on("data", (t) => { dito = (dito + t).slice(-6000); process.stderr.write(t); });
  if (gravar) { await pronta; await gravarRespostas(); await sair(0); }
  [site] = await Promise.all([subirSite(RAIZ, rodada.pasta, { porta: SITE, env: { NEXT_PUBLIC_API: "sim", API_URL: `http://127.0.0.1:${PORTA_API}` } }), pronta]);
  api.on("exit", () => { if (!saindo) { console.error("A API caiu."); sair(1); } });
  if (seguir) watch(RAIZ, { recursive: true }, (_, f) => {
    if (!f || /^(node_modules|\.next|\.git|test)(\/|$)|(^|\/)\.env/.test(f) || !existsSync(join(RAIZ, f)) || !statSync(join(RAIZ, f)).isFile()) return;
    mkdirSync(dirname(join(site.copia, f)), { recursive: true }); copyFileSync(join(RAIZ, f), join(site.copia, f));
  });
  console.log(`Site: ${site.endereco}   API: http://127.0.0.1:${PORTA_API}/api/v1   Apoio: http://127.0.0.1:${APOIO}`);
} catch (e) { console.error(e.message); await sair(1); }

/** As contas comuns, no dia em que o relógio dos testes de tela para (AGORA, em apoio/tela.js). */
async function gravarRespostas() {
  const apoio = async (c) => { const r = await fetch(`http://127.0.0.1:${APOIO}${c}`, { method: "POST" }); if (!r.ok) throw new Error(await r.text()); }, v1 = `http://127.0.0.1:${PORTA_API}/api/v1`, pasta = join(RAIZ, "test/apoio/respostas");
  const guardar = (nome, dado) => writeFileSync(join(pasta, `${nome}.json`), `${JSON.stringify(dado, null, 1)}\n`);
  await apoio(`/semear?em=${encodeURIComponent("2026-12-09T10:00:00-03:00")}`);
  guardar("config", await (await fetch(`${v1}/config`)).json());
  for (const area of ["autonomo", "empresa"]) {
    const r = await fetch(`${v1}/acesso/entrar`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: `${area}-comum@exemplo.com`, senha: "senha-de-teste-1" }) });
    if (!r.ok) throw new Error(`${area} não entrou: ${await r.text()}`);
    const headers = { cookie: r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; "), "x-area": area }, ler = async (c) => (await fetch(v1 + c, { headers })).json();
    guardar(area, await ler(`/${area}/base`)); guardar(`regras-${area}`, await ler("/regras"));
  }
  console.log(`Gravado em ${pasta}`);
}
if (arquivos.length) {
  teste = spawn(process.execPath, ["test/navegador.mjs", ...arquivos], { cwd: RAIZ, stdio: "inherit", env: { ...process.env, SITE_URL: site.endereco, APOIO_URL: `http://127.0.0.1:${APOIO}` } });
  teste.on("exit", (codigo) => sair(codigo ?? 1));
} else console.log("Ctrl+C encerra os dois.");
