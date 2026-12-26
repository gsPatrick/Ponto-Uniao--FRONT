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
/** 26/12/2026: o motivo vinha só com o nome. Com o "Outro" renomeado na API, a tela não sabia qual abre o campo de escrever. */
test("Outro renomeado na API: a tela ainda sabe qual é, em toda lista que tem um", async () => {
  const l = await import(new URL("listas.js", API)), { default: arrumar } = await import("@/lib/config/arrumar"), { isOther } = await import("@/lib/config/listas"), NOVO = "Nenhum desses";
  const trocar = (grupo) => Object.fromEntries(Object.entries(l.LISTAS_INICIAIS[grupo]).map(([k, itens]) => [k, itens.map((i) => (i.id === "outro" ? { ...i, nome: NOVO } : i))]));
  const config = arrumar(l.listasNaTela({ motivos: trocar("motivos"), opcoes: trocar("opcoes"), limites: l.LIMITES })); let vistas = 0;
  for (const grupo of ["motivos", "opcoes"]) for (const [k, ids] of Object.entries(l.FIXOS[grupo])) if (ids.includes("outro")) { vistas += 1; assert.deepEqual(config[grupo][k].filter(([v]) => isOther(config[grupo][k], v)).map(([, nome]) => nome), [NOVO], `${grupo}.${k}`); }
  assert.equal(vistas, 8); assert.equal(isOther([["Outro", "Outro"]], "Outro"), true, "aparelho com a lista antiga guardada"); assert.equal(isOther([["Outro", "Outro", "engano"]], "Outro"), false, "vale o id, e não o nome"); assert.equal(isOther(config.motivos.cancelamento, ""), false);
});
test("imagem do seguro: o código da API vira o endereço da área, e o que não é imagem some", async () => {
  const { arrumarApoio, coverSrc } = await import("@/lib/config/apoio"), texto = (v) => (typeof v === "string" ? v.trim() : ""), le = (imagem) => arrumarApoio({ seguro: { imagem } }, texto).seguro.imagem, id = "3f0c2a34-1111-4222-8333-444455556666";
  assert.equal(coverSrc(le(id), "autonomo"), `/api/v1/seguro/imagem/autonomo/${id}`); assert.equal(coverSrc(le(id), "empresa"), `/api/v1/seguro/imagem/empresa/${id}`); assert.equal(coverSrc(le(id), "admin"), `/api/v1/equipe/seguro/imagem/${id}`);
  for (const ruim of ["https://exemplo.com/a.jpg", "javascript:alert(1)", "data:image/svg+xml;base64,AAAA", 3, null, undefined]) assert.equal(le(ruim), "", String(ruim));
});
