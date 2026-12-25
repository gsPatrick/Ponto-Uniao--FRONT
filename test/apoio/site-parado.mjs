/**
 * Um site só desta rodada, feito de uma cópia do código, em uma porta de 9800 a 9803. No de sempre, salvar um arquivo no meio da
 * rodada entrega script pela metade ("Invalid or unexpected token"), e o teste falha sem defeito nenhum. Some com a rodada.
 */
import { spawn } from "node:child_process";
import { cpSync, mkdirSync, symlinkSync } from "node:fs";
import { createServer } from "node:net";
import { basename, dirname, join } from "node:path";

const FICA = new Set([".git", ".next", "node_modules", "test", ".DS_Store"]);
const livre = (porta) => new Promise((r) => { const s = createServer().once("error", () => r(false)).once("listening", () => s.close(() => r(true))).listen(porta); });
export async function subirSite(raiz, pasta) {
  let porta; for (const p of [9800, 9801, 9802, 9803]) if (await livre(p)) { porta = p; break; }
  if (!porta) throw new Error("As portas de 9800 a 9803 estão ocupadas.");
  const origem = raiz.replace(/\/$/, ""), copia = join(pasta, "copia");
  mkdirSync(copia);
  cpSync(origem, copia, { recursive: true, filter: (de) => de === origem || !((dirname(de) === origem && FICA.has(basename(de))) || basename(de).startsWith(".env")) });
  symlinkSync(join(origem, "node_modules"), join(copia, "node_modules"));
  // Grupo próprio: o Next abre outros processos, e todos precisam sair juntos.
  const p = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-p", String(porta)], { cwd: copia, detached: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } });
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
