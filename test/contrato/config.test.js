/** O valor inicial do front é o mesmo da API, campo a campo: sem isso, a primeira pintura mostraria uma coisa e a API outra. */
import assert from "node:assert/strict";
import { test } from "node:test";
import INICIAL from "@/lib/config/inicial";

const API = new URL("../../../Ponto-Uniao--API/src/config/conteudo/", import.meta.url);

test("contatos, empresa, privacidade e emergência iguais aos da API", async () => {
  const c = await import(new URL("contatos.js", API)), a = await import(new URL("ajuda.js", API));
  assert.deepEqual(INICIAL.contatos, c.CONTATOS);
  assert.deepEqual(INICIAL.empresa, c.EMPRESA);
  assert.deepEqual(INICIAL.privacidade, c.PRIVACIDADE);
  assert.deepEqual(INICIAL.suporte.emergencia, a.EMERGENCIA);
});

/** 25/12/2026: motivos, tamanhos e limites estavam escritos em cada folha do autônomo, e a troca no painel não aparecia. */
test("motivos, opções, limites e camiseta iguais aos da API", async () => {
  const l = await import(new URL("listas.js", API)), { CAMISETA } = await import(new URL("camiseta.js", API));
  const daApi = l.listasNaTela({ ...l.LISTAS_INICIAIS, limites: l.LIMITES });
  for (const parte of ["motivos", "opcoes", "desligados", "limites"]) for (const [k, v] of Object.entries(INICIAL[parte])) assert.deepEqual(v, daApi[parte][k], `${parte}.${k}`);
  assert.deepEqual(INICIAL.limites, daApi.limites, "limite novo na API entra aqui também");
  assert.deepEqual(Object.keys(INICIAL.desligados).sort(), Object.keys(daApi.desligados).sort());
  assert.deepEqual(INICIAL.camiseta, { ...CAMISETA, local: "" }); // na API é só um exemplo, e o exemplo não aparece para a pessoa
});

/** 25/12/2026: assuntos, situações, pedidos sobre os dados, novidades e o texto da conta bloqueada estavam escritos nas folhas. */
test("suporte, pedidos sobre os dados, novidades e bloqueio iguais aos da API", async () => {
  const a = await import(new URL("ajuda.js", API)), l = await import(new URL("listas.js", API)), { BLOQUEIO } = await import(new URL("bloqueio.js", API));
  assert.deepEqual(INICIAL.suporte, { assuntos: a.ASSUNTOS, situacoes: a.SITUACOES, emergencia: a.EMERGENCIA });
  assert.deepEqual(INICIAL.lgpd, { pedidos: l.pedidosNaTela(l.LISTAS_INICIAIS.lgpd) });
  assert.deepEqual(INICIAL.novidades, a.NOVIDADES); assert.deepEqual(INICIAL.bloqueio, BLOQUEIO);
});
test("avisos: as mesmas escolhas da API, com os mesmos obrigatórios", async () => {
  const { AVISOS } = await import(new URL("avisos.js", API)), { TIPOS } = await import(new URL("../../features/avisos/avisos.constants.js", API));
  for (const [area, tipos] of Object.entries(TIPOS)) {
    const dela = Object.values(AVISOS).filter((a) => [area, "todos"].includes(a.area)), quais = [...new Set(Object.values(tipos).map((t) => t.escolha).filter(Boolean))];
    assert.deepEqual(Object.keys(INICIAL.avisos[area].escolhas).sort(), quais.sort());
    for (const e of quais) assert.equal(INICIAL.avisos[area].escolhas[e].obrigatorio, dela.some((a) => tipos[a.tipo]?.escolha === e && a.fixo && a.canais.includes("sino")), `${area}.${e}`);
  }
});
