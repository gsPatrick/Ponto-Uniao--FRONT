/** Cadastro e convite com a API: cada resposta, cada situação, campo nulo ou faltando e texto enorme. O que a pessoa escreveu nunca se perde. */
import { abrir, cabe, expect } from "../apoio/tela.js";
import { demora, fingirApi, recusa, test, TODAS } from "../apoio/api-de-mentira.js";
import { imagem } from "../apoio/imagem.js";
import { QUEBRADO } from "../apoio/volumes.js";

const FORA = { dentro: false }, EM = "2026-12-08T10:00:00-03:00";
const LUGAR = { cep: "01001-000", rua: "Praça da Sé", numero: "1", complemento: "", bairro: "Sé", cidade: "São Paulo", uf: "SP", cepVisto: "01001-000", cepLido: true };
const RESPOSTA = { itens: [], motivo: "", corrigir: [], motivos: {}, revisao: false, enviadoEm: null, decididoEm: null };
const arquivo = (papel) => ({ id: papel, papel, tipo: "image/jpeg", tamanho: 9000, em: EM, endereco: `/v1/arquivos/${papel}/conteudo` });
const doc = (id, nome, papeis, soFoto = false) => ({ id, nome, ajuda: "Com tudo legível.", texto: "Com tudo legível.", soFoto, exigido: true, papeis, enviado: true });
const CASOS = {
  autonomo: { tela: "/cadastro", vazio: { tipo: "autonomo", status: "dados", max: 0, email: "ana@exemplo.com", nome: "Ana Souza", cpf: "•••.982.247-••", documentos: [doc("identidade", "Documento com foto", ["frente", "verso"]), doc("selfie", "Selfie", ["selfie"], true)], arquivos: {}, ...RESPOSTA },
    cheio: { max: 6, nascimento: "10/05/1995", celular: "(11) 90000-0000", mae: "", semMae: true, contatoNome: "", contatoTelefone: "", ...LUGAR, documento: "rg", funcoes: [], distancia: "5", dias: [], transporte: "", experiencias: [], pixTipo: "cpf", pixChave: "", pixCelular: null, pixEmail: null, arquivos: Object.fromEntries(["frente", "verso", "selfie"].map((p) => [p, arquivo(p)])) },
    etapas: ["dados", "endereco", "documento", "selfie", "trabalho", "recebimento", "revisao"], campo: ["Nome completo", "nome", "Ana Souza Lima"], corrigir: ["selfie", "dados"] },
  empresa: { tela: "/cadastro/empresa", vazio: { tipo: "empresa", status: "dados", max: 0, email: "loja@exemplo.com", nome: "Mercado Modelo", razao: "Mercado Modelo Ltda.", atividade: "Mercado", cnpj: "11.444.777/0001-61", respCpf: "", documentos: [doc("contrato-social", "Contrato social", ["contrato"]), doc("responsavel", "Documento do responsável", ["frente", "verso"])], arquivos: {}, ...RESPOSTA },
    cheio: { max: 6, segmento: "mercado", telefone: "(11) 3000-0000", respNome: "Sônia Prates", respCpf: "•••.982.247-••", respCelular: "(11) 90000-0000", vinculo: "socio", unidade: "Centro", chegada: "", ...LUGAR, gestores: [], emailFatura: null, pagamento: "boleto", limite: "0", pedido: "", arquivos: Object.fromEntries(["contrato", "frente", "verso"].map((p) => [p, arquivo(p)])) },
    etapas: ["empresa", "responsavel", "documentos", "unidade", "equipe", "cobranca", "revisao"], campo: ["Nome da empresa", "nome", "Mercado Modelo Centro"], corrigir: ["contrato", "responsavel"] },
};
const limpa = async (page, nome) => { const t = await page.locator("body").innerText(); expect.soft(t, nome).not.toMatch(QUEBRADO); expect.soft(t, nome).not.toContain("Demonstração"); await cabe(page); };
/** A API de mentira, com um cadastro que muda como o de verdade. */
async function cadastro(page, area, extra = {}, caminho = "") {
  const { tela, vazio } = CASOS[area], conta = { ...structuredClone(vazio), ...structuredClone(extra) }, api = await fingirApi(page, area === "empresa" ? area : "autonomo", FORA);
  api.quando("GET /cadastro", () => ({ corpo: conta })); api.quando("PATCH /cadastro", ({ corpo }) => { Object.assign(conta, corpo); return { corpo: conta }; });
  await page.goto(tela + caminho); return { api, conta, tela };
}
const titulo = (page) => page.locator("main h1").filter({ visible: true }).first();

CASOS.aplicativo = { ...CASOS.autonomo, tela: "/autonomo/cadastro" }; // as mesmas peças, dentro do aplicativo
for (const area of ["autonomo", "empresa", "aplicativo"]) {
  const { vazio, cheio, etapas, campo: [rotulo, id, novo], corrigir } = CASOS[area];
  test(`${area}: o cadastro que não abre oferece tentar de novo, em cada falha; a demora mostra a espera`, async ({ page }) => {
    test.setTimeout(240_000);
    const { api } = await cadastro(page, area); await expect(titulo(page)).toBeVisible({ timeout: 45_000 });
    for (const [nome, r] of Object.entries(TODAS).filter(([n]) => !["nao-entrou", "nao-existe", "vazia"].includes(n))) {
      api.quando("GET /cadastro", r); await page.reload(); await expect(page.getByRole("heading", { name: "Seu cadastro não abriu." }), nome).toBeVisible({ timeout: 45_000 }); await limpa(page, nome);
      api.quando("GET /cadastro", { corpo: vazio }); await page.getByRole("button", { name: "Tentar de novo" }).click(); await expect(page.getByLabel(rotulo), nome).toBeVisible();
    }
    api.quando("GET /cadastro", demora(3000, { corpo: vazio })); await page.reload(); await expect(page.locator("main")).toBeVisible(); await expect(page.locator("main h1")).toHaveCount(0); await expect(page.getByLabel(rotulo)).toBeVisible();
  });
  for (const [nome, r] of [["sem sessão", recusa("sem-sessao", 401)], ["sem cadastro", recusa("nao-existe")]]) test(`${area}: ${nome}, volta para criar a conta`, async ({ page }) => {
    const { api, tela } = await cadastro(page, area); api.quando("GET /cadastro", r); await page.goto(tela); await page.waitForURL(/\/entrar\?etapa=cadastro/, { timeout: 45_000 });
  });
  test(`${area}: Continuar diz cada recusa, guarda o que foi escrito e segue quando a API aceita`, async ({ page }) => {
    test.setTimeout(240_000);
    const { api, conta } = await cadastro(page, area, { ...cheio, max: 0 }); const nomeDele = page.getByLabel(rotulo), continuar = page.getByRole("button", { name: "Continuar" });
    await nomeDele.fill(novo);
    for (const [nome, r] of Object.entries(TODAS).filter(([n]) => !["nao-entrou", "vazia"].includes(n))) { api.quando("PATCH /cadastro", r); await continuar.click(); await expect(page.locator("form [role=alert]").first(), nome).toHaveText(/\S/); await expect(nomeDele).toHaveValue(novo); await limpa(page, nome); }
    api.quando("PATCH /cadastro", recusa("dado-invalido", 400, "Este nome não serve.", { campo: id })); await continuar.click(); await expect(page.getByText("Este nome não serve.").first()).toBeVisible(); await expect(nomeDele).toHaveAttribute("aria-invalid", "true");
    api.quando("PATCH /cadastro", recusa("sem-sessao", 401)); await continuar.click(); await expect(page.getByRole("dialog")).toBeVisible(); await page.reload(); await expect(nomeDele).toHaveValue(novo);
    api.quando("PATCH /cadastro", ({ corpo }) => { Object.assign(conta, corpo); return { corpo: conta }; }); await continuar.click(); await expect.poll(() => new URL(page.url()).searchParams.get("etapa")).toBe(etapas[1]);
    expect(api.pedidos("PATCH /cadastro").at(-1).corpo).toEqual({ [id]: novo, max: 1 });
  });
  test(`${area}: cada etapa abre com tudo preenchido, com nulo, sem os campos e com texto enorme`, async ({ page }) => {
    test.setTimeout(300_000);
    const so = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !["max", "arquivos"].includes(k)));
    const grande = Object.fromEntries(Object.entries({ ...vazio, ...cheio }).filter(([k, v]) => typeof v === "string" && !["tipo", "status", "cep", "cepVisto", "uf", "documento", "distancia", "pixTipo", "vinculo", "pagamento", "limite", "segmento", "transporte"].includes(k)).map(([k]) => [k, "Textomuitocompridoquenaocabe sem fim ".repeat(5).slice(0, 160)]));
    for (const [nome, extra] of [["cheio", cheio], ["nulo", { max: 6, ...Object.fromEntries(Object.keys(so(cheio)).map((k) => [k, null])), documentos: null, arquivos: null, itens: null, motivos: null, corrigir: null }], ["faltando", { max: 6 }], ["enorme", { ...cheio, ...grande }]]) {
      const conta = { ...vazio, ...extra }, api = nome === "cheio" ? (await cadastro(page, area, extra)).api : null; if (api) page.minhaApi = api;
      page.minhaApi.quando("GET /cadastro", { corpo: conta });
      for (const etapa of etapas) { await page.goto(`${CASOS[area].tela}?etapa=${etapa}`); await expect(titulo(page), `${nome} ${etapa}`).toBeVisible({ timeout: 45_000 }); await expect(page.getByText("Esta tela não abriu")).toHaveCount(0); await limpa(page, `${nome} ${etapa}`); }
    }
  });
  test(`${area}: arquivo recusado, grande demais, sem rede e aceito`, async ({ page }) => {
    const { api, conta } = await cadastro(page, area, { ...cheio, max: 2, arquivos: {} }, `?etapa=${etapas[2]}`); await expect(titulo(page)).toBeVisible({ timeout: 45_000 });
    const foto = { name: "frente.png", mimeType: "image/png", buffer: await imagem(page) }, mandar = () => page.locator('input[type="file"]:not([capture])').nth(area === "empresa" ? 1 : 0).setInputFiles(foto);
    const LUGAR_CERTO = { corpo: { id: "a1", enviarPara: "/v1/arquivos/a1/conteudo", metodo: "PUT", maximoMb: 10 } };
    for (const [pedido, r] of [["POST /cadastro/arquivos", recusa("interno")], ["POST /cadastro/arquivos", TODAS["sem rede"]], ["PUT /arquivos/a1/conteudo", recusa("arquivo", 413, "O arquivo passa de 10 MB.")], ["PUT /arquivos/a1/conteudo", recusa("arquivo", 400, "Não deu para ler esta foto.")], ["PUT /arquivos/a1/conteudo", recusa("em-andamento")]]) {
      api.quando("POST /cadastro/arquivos", LUGAR_CERTO); api.quando(pedido, r); await mandar(); await expect(page.locator("form [role=alert]").first()).toHaveText(r.corpo?.message ?? /Sem conexão/); await limpa(page, pedido);
    }
    api.quando("PUT /arquivos/a1/conteudo", () => { conta.arquivos = { frente: { ...arquivo("frente"), em: "2026-12-09T13:00:00Z" } }; return { corpo: {} }; }); await mandar(); await expect(page.getByText("Enviada.")).toBeVisible();
  });
  test(`${area}: em análise, corrigir, recusado, aprovado e situação que a tela não conhece`, async ({ page }) => {
    test.setTimeout(180_000);
    const { api, tela } = await cadastro(page, area, { ...cheio, status: "analise", enviadoEm: EM, itens: [{ nome: "Dados enviados", pronto: true }, { nome: "Documento", pronto: false }] });
    const com = async (extra) => { api.quando("GET /cadastro", { corpo: { ...vazio, ...cheio, ...extra } }); await page.goto(tela); await expect(titulo(page)).toBeVisible({ timeout: 45_000 }); await limpa(page, extra.status); };
    await expect(page.getByRole("heading", { name: "Recebemos seu cadastro" })).toBeVisible({ timeout: 45_000 }); await expect(page.getByText(/Enviado em 08\/12/)).toBeVisible();
    await com({ status: "analise", enviadoEm: null, itens: [] }); await com({ status: "corrigir", corrigir, motivos: { [corrigir[0]]: "Ficou escuro. ".repeat(20) }, motivo: "", decididoEm: "2026-12-09T09:00:00-03:00" }); await expect(page.getByText("Ficou escuro.").first()).toBeVisible();
    await com({ status: "corrigir", corrigir: ["coisa-nova"], motivos: null, motivo: null, decididoEm: EM }); await com({ status: "recusado", motivo: "Os dados não conferem. ".repeat(15), revisao: false });
    api.quando("POST /cadastro/revisao", recusa("interno")); await page.getByRole("button", { name: "Pedir revisão" }).click(); await expect(page.locator("form [role=alert]").first()).toBeVisible();
    api.quando("POST /cadastro/revisao", { corpo: { ...vazio, ...cheio, status: "recusado", revisao: true } }); await page.getByRole("button", { name: "Pedir revisão" }).click(); await expect(page.getByRole("button", { name: "Retirar pedido" })).toBeVisible();
    api.quando("GET /cadastro", { corpo: { ...vazio, ...cheio, status: "aprovado" } }); await page.goto(tela); const abrirArea = page.getByRole("button", { name: "Abrir minha área" }); await expect(abrirArea).toBeVisible({ timeout: 45_000 }); await limpa(page, "aprovado");
    api.quando("POST /cadastro/entrar", recusa("cadastro-pendente", 422, "Seu cadastro ainda não foi aprovado.")); await abrirArea.click(); await expect(page.getByText("Seu cadastro ainda não foi aprovado.")).toBeVisible();
    api.quando("GET /cadastro", { corpo: { ...vazio, ...cheio, status: "situacao-nova" } }); await page.goto(tela); await expect(page.locator("main")).toBeVisible(); await limpa(page, "situação nova");
  });
  test(`${area}: enviar o cadastro diz cada recusa e aponta a etapa`, async ({ page }) => {
    const { api, conta } = await cadastro(page, area, cheio, "?etapa=revisao"); await expect(page.getByRole("heading", { name: "Está tudo certo?" })).toBeVisible({ timeout: 45_000 }); await page.getByRole("checkbox").check({ force: true });
    for (const r of [recusa("interno"), recusa("muitas-tentativas"), recusa("cadastro-fechado", 422, "Seu cadastro está em análise.")]) { api.quando("POST /cadastro/enviar", r); await page.getByRole("button", { name: /Enviar cadastro/ }).click(); await expect(page.locator("form [role=alert]").first()).toContainText(r.corpo.message); }
    await expect(page.getByRole("button", { name: "Ver como ficou" })).toBeVisible();
    api.quando("POST /cadastro/enviar", recusa("cadastro-incompleto", 422, "O CEP tem 8 números.", { campo: "cep" })); await page.getByRole("button", { name: /Enviar cadastro/ }).click(); await expect(page.getByRole("button", { name: /^Ir para/ })).toBeVisible();
    api.quando("POST /cadastro/enviar", () => ({ corpo: Object.assign(conta, { status: "analise", enviadoEm: EM }) })); await page.getByRole("button", { name: /Enviar cadastro/ }).click(); await expect(page.getByRole("heading", { name: "Recebemos seu cadastro" })).toBeVisible();
  });
}

const CONVITE = { situacao: "aberto", foto: "", empresa: "Mercado Modelo", papel: "gerente", unidade: "Centro", nome: "Rui Tavares", email: "ru•••@exemplo.com" };
test("convite: nunca diz que não vale antes da resposta; cada falha oferece tentar de novo; cada situação tem a sua tela", async ({ page }) => {
  test.setTimeout(240_000);
  const api = await fingirApi(page, "empresa", FORA); api.quando("GET /convites/t1", demora(8000, { corpo: CONVITE })); await page.goto("/convite?g=t1", { waitUntil: "commit" }); await expect(page.locator("main").first()).toBeVisible(); await expect(page.locator("main h1")).toHaveCount(0); await expect(page.getByRole("heading", { name: "Você recebeu um convite" })).toBeVisible({ timeout: 45_000 });
  for (const [nome, r] of Object.entries(TODAS).filter(([n]) => !["vazia", "dado-invalido"].includes(n))) { api.quando("GET /convites/t1", r); await page.goto("/convite?g=t1"); await expect(page.getByRole("heading", { name: "O convite não abriu." }), nome).toBeVisible({ timeout: 45_000 }); api.quando("GET /convites/t1", { corpo: CONVITE }); await page.getByRole("button", { name: "Tentar de novo" }).click(); await expect(page.getByRole("heading", { name: "Você recebeu um convite" }), nome).toBeVisible(); }
  for (const [corpo, nome] of [[{ situacao: "usado" }, "Este convite já foi usado"], [{ situacao: "vencido" }, "Este convite venceu"], [{ situacao: "cancelado" }, "Este convite não vale mais"], [{ situacao: "invalido" }, "Não achamos este convite"], [{ situacao: "nova" }, "Não achamos este convite"], [{}, "Não achamos este convite"], [{ situacao: null }, "Não achamos este convite"], [{ ...CONVITE, temConta: true }, "Este e-mail já abre outra empresa"]]) { api.quando("GET /convites/t1", { corpo }); await page.goto("/convite?g=t1"); await expect(page.getByRole("heading", { name: nome })).toBeVisible({ timeout: 45_000 }); await limpa(page, nome); }
  await page.goto("/convite"); await expect(page.getByRole("heading", { name: "Não achamos este convite" })).toBeVisible({ timeout: 45_000 });
  // 26/12/2026: endereço comprido demais dizia "Ele continua valendo".
  api.quando("GET /convites/t1", recusa("dado-invalido", 400, "Confira os dados.")); await page.goto("/convite?g=t1"); await expect(page.getByRole("heading", { name: "Não achamos este convite" })).toBeVisible({ timeout: 45_000 });
});
test("convite: aceitar diz cada recusa, guarda o que foi escrito e entra; nulo e enorme cabem", async ({ page }) => {
  test.setTimeout(240_000);
  const api = await fingirApi(page, "empresa", FORA), com = async (extra) => { api.quando("GET /convites/t1", { corpo: { ...CONVITE, ...extra } }); await page.goto("/convite?g=t1"); await expect(page.getByLabel("Seu nome")).toBeVisible({ timeout: 45_000 }); await limpa(page, JSON.stringify(extra).slice(0, 60)); };
  await com({ foto: null, unidade: null, nome: null }); await com({ email: null }); await expect(page.locator("form")).not.toContainText("com o e-mail"); await com({ nome: undefined, email: undefined }); // 26/12/2026: nome ou e-mail nulo derrubava a tela
  api.quando("GET /convites/t1", { corpo: { ...CONVITE, papel: "papel-novo" } }); await page.goto("/convite?g=t1"); await expect(page.getByRole("heading", { name: "O convite não abriu." })).toBeVisible({ timeout: 45_000 }); await com({ empresa: null }); await com({ empresa: "Mercadomuitocompridoquenaocabe em lugar nenhum ".repeat(3), unidade: "Unidade do bairro mais longe da cidade", email: `${"a".repeat(60)}@exemplo.com` }); await com({});
  await page.getByLabel("Seu nome").fill("Rui Tavares"); await page.getByLabel("Crie uma senha").fill("senha-de-teste-1"); const aceitar = page.getByRole("button", { name: "Aceitar e entrar" });
  for (const [nome, r] of Object.entries(TODAS).filter(([n]) => !["vazia", "nao-existe", "nao-entrou"].includes(n))) { api.quando("POST /convites/t1/aceitar", r); await aceitar.click(); await expect(page.locator("form [role=alert]").filter({ visible: true }).first(), nome).toHaveText(/\S/); await expect(page.getByLabel("Seu nome")).toHaveValue("Rui Tavares"); }
  api.quando("POST /convites/t1/aceitar", recusa("convite-vencido", 410, "Este convite venceu.")); await aceitar.click(); await expect(page.getByRole("heading", { name: "Este convite venceu" })).toBeVisible();
  await com({}); await page.getByLabel("Seu nome").fill("Rui Tavares"); await page.getByLabel("Crie uma senha").fill("senha-de-teste-1"); api.quando("POST /convites/t1/aceitar", { corpo: { tipo: "empresa" } }); await aceitar.click(); await expect(page.getByText("Rui, você entrou em Mercado Modelo como")).toBeVisible();
});
