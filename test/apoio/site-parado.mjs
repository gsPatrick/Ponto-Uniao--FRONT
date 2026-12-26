/**
 * Um site só desta rodada, feito de uma cópia do código, em uma porta de 9800 a 9803. No de sempre, salvar um arquivo no meio da
 * rodada entrega script pela metade ("Invalid or unexpected token"), e o teste falha sem defeito nenhum. Some com a rodada.
 * A cópia leva só o que o Git guardaria: código ignorado por engano falta aqui, e a rodada reprova.
 */
import { execFileSync, spawn } from "node:child_process";
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdirSync, symlinkSync } from "node:fs";
import { createServer } from "node:net";
import { basename, dirname, join } from "node:path";

const FICA = new Set([".git", ".next", "node_modules", "test", ".DS_Store"]);
export const portaLivre = (porta) => new Promise((r) => { const s = createServer().once("error", () => r(false)).once("listening", () => s.close(() => r(true))).listen(porta); });
/** Sem segredo, sem peso. Uma cópia tirada de um ponto de volta não tem Git: já é só o que ele guardou. */
export function copiarSite(origem, copia) {
  mkdirSync(copia);
  if (existsSync(join(origem, ".git"))) {
    const arquivos = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: origem, encoding: "utf8", maxBuffer: 1e8 }).split("\0");
    for (const f of arquivos.filter((f) => f && !FICA.has(f.split("/")[0]) && !basename(f).startsWith(".env") && existsSync(join(origem, f)))) { mkdirSync(dirname(join(copia, f)), { recursive: true }); copyFileSync(join(origem, f), join(copia, f)); }
  } else {
    console.log(`Sem Git em ${origem}: a rodada usa a pasta inteira.`);
    cpSync(origem, copia, { recursive: true, filter: (de) => de === origem || !((dirname(de) === origem && FICA.has(basename(de))) || basename(de).startsWith(".env")) });
  }
  symlinkSync(join(origem, "node_modules"), join(copia, "node_modules"));
}
/** porta e env: para o teste ligado, que tem as dele (test/ligado.mjs). */
export async function subirSite(raiz, pasta, { porta, env } = {}) {
  if (!porta) for (const p of [9800, 9801, 9802, 9803]) if (await portaLivre(p)) { porta = p; break; }
  if (!porta) throw new Error("As portas de 9800 a 9803 estão ocupadas.");
  const origem = raiz.replace(/\/$/, ""), copia = join(pasta, "copia");
  copiarSite(origem, copia);
  // O Next guarda só 5 telas e descarta as paradas há 60 s. Ao recompilar, recarrega a página no meio do teste: a tela volta à anterior ou fica sem título.
  appendFileSync(join(copia, "next.config.mjs"), "\nnextConfig.onDemandEntries = { maxInactiveAge: 3_600_000, pagesBufferLength: 100 };\n");
  // Grupo próprio: o Next abre outros processos, e todos precisam sair juntos.
  const p = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", String(porta)], { cwd: copia, detached: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", ...env } });
  const matar = () => { try { process.kill(-p.pid, "SIGTERM"); } catch { /* já saiu */ } };
  process.once("exit", matar); // Ctrl+C antes de o site subir não pode deixar a porta presa
  let saida = ""; for (const s of [p.stdout, p.stderr]) s.on("data", (t) => { saida = (saida + t).slice(-3000); });
  const fechar = () => new Promise((r) => { if (p.exitCode !== null || p.signalCode) return r(); p.once("exit", r); matar(); });
  const endereco = `http://localhost:${porta}`;
  for (const fim = Date.now() + 120_000; Date.now() < fim && p.exitCode === null;) {
    if ((await fetch(`${endereco}/entrar`).catch(() => null))?.ok) return { endereco, copia, fechar };
    await new Promise((r) => { setTimeout(r, 250); });
  }
  await fechar(); throw new Error(`O site da rodada não subiu:\n${saida}`);
}
