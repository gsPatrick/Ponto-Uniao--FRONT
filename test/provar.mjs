/**
 * npm run test:provas [-- parte do nome, outra parte]. Desfaz cada correção em uma cópia do site e confere que o teste de tela falha.
 * O arquivo do projeto nunca é tocado. Trecho que não existe mais no código é prova velha: atualize test/regressao/provas.mjs.
 */
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { abrirRodada, conferirEspaco } from "./apoio/rodada.mjs";
import { subirSite } from "./apoio/site-parado.mjs";
import { encerrarFilhos, esperarVez, SEM_PROGRESSO, vigiar } from "./apoio/vez.mjs";
import { PROVAS } from "./regressao/provas.mjs";

const cwd = fileURLToPath(new URL("../", import.meta.url)), filtros = process.argv.slice(2).map((f) => f.toLowerCase());
try { conferirEspaco(); } catch (e) { console.error(e.message); process.exit(1); }
const vez = await esperarVez();
const rodada = abrirRodada();
let filho, encerrando, parou = false;
// Cada teste já se vigia em navegador.mjs. Aqui é um minuto a mais, para ele se encerrar primeiro.
const vigia = vigiar({ limite: SEM_PROGRESSO + 60, sinal: vez.sinal, async aoTravar() { console.error("\nA prova ficou sem progresso e foi encerrada, com o que ela abriu. O resultado não vale."); parou = true; await (encerrando = encerrarFilhos()); rodada.fechar(); process.exit(1); } });
for (const sinal of ["SIGINT", "SIGTERM"]) process.on(sinal, () => { parou = true; filho?.kill("SIGTERM"); });
/** Sai quantos testes passaram e quantos falharam: "nenhum teste achado" não pode valer como falha provada. */
const rodar = (site, { teste, nome }) => new Promise((r) => {
  let saida = "";
  filho = spawn(process.execPath, ["test/navegador.mjs", teste, "-g", `${nome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`], { cwd, env: { ...process.env, SITE_URL: site.endereco, TESTE_TEM_A_VEZ: "1", TESTE_PARTES: "1" } });
  for (const s of [filho.stdout, filho.stderr]) s.on("data", (t) => { vigia.progresso(); saida += t; });
  filho.on("close", () => r({ passou: Number(/(\d+) passed/.exec(saida)?.[1] ?? 0), falhou: Number(/(\d+) failed/.exec(saida)?.[1] ?? 0), travou: saida.includes("minutos sem progresso"), motivo: /Error: .*/.exec(saida)?.[0] ?? "" }));
});
let ruins = 0, site;
try {
  site = await subirSite(cwd, rodada.pasta);
  for (const prova of PROVAS.filter((p) => !filtros.length || filtros.some((f) => `${p.teste} ${p.nome}`.toLowerCase().includes(f)))) {
    if (parou) break;
    const arquivo = join(site.copia, prova.arquivo), certo = readFileSync(arquivo, "utf8");
    let problema = certo.split(prova.de).length !== 2 ? "prova velha: o trecho mudou" : "", motivo = "";
    if (!problema) {
      const com = await rodar(site, prova);
      if (com.passou !== 1 || com.falhou) problema = `com a correção, o teste não passou: ${com.motivo || "não foi achado"}`;
      else {
        writeFileSync(arquivo, certo.replace(prova.de, () => prova.para));
        const sem = await rodar(site, prova); ({ motivo } = sem);
        writeFileSync(arquivo, certo);
        if (sem.travou) problema = "a rodada sem a correção travou: não prova nada, rode de novo";
        else if (sem.falhou !== 1) problema = "sem a correção, o teste continuou passando: ele não pega o erro";
      }
    }
    if (problema) ruins++;
    console.log(`${problema ? "✖" : "✔"} ${prova.nome}\n  ${problema || `falha sem a correção: ${motivo}`}`);
  }
} catch (e) { console.error(e.message); ruins++; } finally { await encerrando; await site?.fechar(); rodada.fechar({ esperados: ["copia"] }); }
process.exit(encerrando ? 1 : parou ? 130 : ruins ? 1 : 0);
