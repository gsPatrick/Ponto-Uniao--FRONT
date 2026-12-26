/**
 * Um navegador de testes por vez no computador: quem chega depois espera, na ordem de chegada.
 * Cada rodada deixa uma senha com o seu número de processo. Senha de processo que já terminou não segura ninguém.
 * Rodada travada também não segura (25/12/2026: um Chrome que não respondia parou a fila por 48 minutos):
 *   - vigiar() encerra a própria rodada que fica sem progresso, com tudo o que ela abriu e nada além disso;
 *   - se nem isso ela consegue, a senha dela para de dar sinal e quem espera passa, sem encerrar o processo dela.
 * Os limites contam voltas de um segundo, não a hora: o computador dormir não é travar.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Sem nenhuma saída por este tempo, a rodada travou. O teste mais demorado tem limite próprio de 5 minutos. */
export const SEM_PROGRESSO = 7 * 60;
/** Quem espera dá mais tempo, para a rodada travada se encerrar sozinha antes. */
export const SEM_SINAL = 9 * 60;
const SINAL = "sinal"; // senha vazia é de versão antiga, que não dá sinal: essa só sai da frente quando o processo termina

const pausa = (ms) => new Promise((r) => { setTimeout(r, ms); });
const vivo = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
const daSenha = (nome) => Number(nome.split("-")[1]);
const ler = (caminho) => { try { return { sinal: readFileSync(caminho, "utf8") !== "", quando: statSync(caminho).mtimeMs }; } catch { return null; } };
/** Devolve soltar(), com soltar.sinal() para quem tem a vez dizer que segue andando. avisar(n) diz quantas há na frente, só quando muda. */
export async function esperarVez({ pasta = join(tmpdir(), "ponto-vez-do-navegador"), pid = process.pid, chegou = Date.now(), limite = SEM_SINAL, vagas = Number(process.env.TESTE_VAGAS || 1), avisar = (n) => console.log(`Na fila do navegador: ${n} na frente.`), avisarParada = (p) => console.log(`A rodada do processo ${p} parou de dar sinal. Esta passa na frente, e aquele processo não foi encerrado.`), dormir = () => pausa(1000) } = {}) {
  mkdirSync(pasta, { recursive: true });
  const minha = `${String(chegou).padStart(15, "0")}-${pid}`, caminho = join(pasta, minha), soltar = () => rmSync(caminho, { force: true }), vistas = new Map();
  soltar.sinal = () => writeFileSync(caminho, SINAL);
  const parada = (nome) => {
    const agora = ler(join(pasta, nome)); if (!agora?.sinal) return false;
    const antes = vistas.get(nome), voltas = antes?.quando === agora.quando ? antes.voltas + 1 : 0;
    vistas.set(nome, { quando: agora.quando, voltas });
    if (voltas === limite) avisarParada(daSenha(nome));
    return voltas >= limite;
  };
  process.once("exit", soltar);
  for (let antes = 0; ;) {
    soltar.sinal();
    const frente = readdirSync(pasta).filter((n) => n < minha && vivo(daSenha(n)) && !parada(n)).length;
    if (frente < vagas) return soltar;
    if (frente !== antes) avisar(frente);
    antes = frente; await dormir();
  }
}
/** Chama aoTravar() uma vez se progresso() ficar `limite` segundos sem ser chamado. */
export function vigiar({ limite = SEM_PROGRESSO, sinal = () => {}, aoTravar, cadaSegundo = (f) => setInterval(f, 1000) }) {
  let voltas = 0;
  const relogio = cadaSegundo(() => { voltas += 1; if (voltas === limite) aoTravar(); });
  return { progresso() { voltas = 0; sinal(); }, parar() { clearInterval(relogio); } };
}
const processos = () => new Map(execFileSync("ps", ["-axo", "pid=,ppid=,lstart="], { encoding: "utf8" }).trim().split("\n").map((l) => { const [pid, pai, ...nasceu] = l.trim().split(/\s+/); return [Number(pid), { pai: Number(pai), nasceu: nasceu.join(" ") }]; }));
/** Encerra só o que nasceu do processo `raiz`, e não ele. Pede primeiro; quem não sair em `espera` ms é forçado. Devolve quantos precisaram. */
export async function encerrarFilhos(raiz = process.pid, { espera = 5000 } = {}) {
  const antes = processos(), meus = new Set([raiz]);
  for (let n = 0; n !== meus.size;) { n = meus.size; for (const [pid, { pai }] of antes) if (meus.has(pai)) meus.add(pid); }
  meus.delete(raiz);
  const mandar = (pid, s) => { try { process.kill(pid, s); } catch { /* já saiu */ } };
  // O número pode ser reaproveitado por outro programa: só vale se nasceu na mesma hora.
  const restam = () => { const agora = processos(); return [...meus].filter((p) => agora.get(p)?.nasceu === antes.get(p).nasceu); };
  for (const p of meus) mandar(p, "SIGTERM");
  let sobra = restam(); for (const fim = Date.now() + espera; sobra.length && Date.now() < fim; sobra = restam()) await pausa(100);
  for (const p of sobra) mandar(p, "SIGKILL");
  return sobra.length;
}
