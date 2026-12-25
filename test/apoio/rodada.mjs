/** Igual a API/test/apoio/rodada.js: confere o espaço antes e apaga depois só o que a própria rodada criou. */
import { existsSync, mkdtempSync, readdirSync, realpathSync, rmSync, statfsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const MINIMO_MB = 4096; // [EX] com menos, o disco cheio aparece como erro de teste
export const livresMB = (pasta = tmpdir()) => { const d = statfsSync(pasta); return Math.floor((d.bavail * d.bsize) / 2 ** 20); };
export function conferirEspaco(minimo = MINIMO_MB, livres = livresMB()) {
  if (livres < minimo) throw new Error(`Pouco espaço no disco: ${livres} MB livres, e os testes pedem ${minimo} MB. Libere espaço e rode de novo. Nada foi rodado.`);
}
/**
 * Uma pasta só desta rodada. Tudo o que os testes escreverem em TMPDIR cai nela, então apagar a pasta não pega arquivo de ninguém.
 * fechar() apaga e devolve o que os testes esqueceram para trás, para consertar o teste.
 */
export function abrirRodada() {
  const pasta = realpathSync(mkdtempSync(join(tmpdir(), "ponto-rodada-")));
  return { pasta, env: { TMPDIR: pasta, TMP: pasta, TEMP: pasta }, fechar({ esperados = [] } = {}) {
    if (!existsSync(pasta)) return [];
    const sobras = readdirSync(pasta).filter((n) => !esperados.some((e) => n.startsWith(e)));
    rmSync(pasta, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    if (existsSync(pasta)) sobras.push(`${pasta} não pôde ser apagada`);
    return sobras;
  } };
}
