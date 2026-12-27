/**
 * Pagamento automático pela Efí. Rotas: /gateway, em services/live/acoes/admin-pessoas.js. Na DEMONSTRAÇÃO, nada sai deste aparelho, e a Efí nunca é chamada.
 * O que a pessoa digita não é guardado: só os 4 últimos sinais, como a API devolve. Ligar continua sendo a regra MONEY_MODE, em services/rules.js, e só o dono salva, com senha.
 */
import { useSyncExternalStore } from "react";
import { fail } from "@/services/admin/store";
import { LIVE } from "@/lib/api";
import { onBase } from "@/services/live/base";
import { link, linkRead } from "@/services/live/ligar";
import { rulesNow } from "@/services/rules";

const KEY = "ponto.gateway", WRONG = "errada123", YEAR = 365 * 864e5;
const EMPTY = { dados: null, certificado: null, teste: null, pareceres: {}, falta: [] };
let state = null;
const subs = new Set();
const read = () => { try { const v = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY)) }; return { ...v, pareceres: v.pareceres ?? {} }; } catch { return EMPTY; } };
const now = () => (typeof window === "undefined" ? EMPTY : (state ??= read()));
const save = (next) => { try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { fail("sem-espaco", "Este aparelho está sem espaço livre. Nada mudou.", 507); } state = next; subs.forEach((f) => f()); };
if (typeof window !== "undefined") window.addEventListener("storage", (e) => { if (e.key === KEY || e.key === null) { state = read(); subs.forEach((f) => f()); } });
const subscribe = (f) => { subs.add(f); state = typeof window === "undefined" ? null : read(); return () => subs.delete(f); };
const shown = linkRead("gatewayNow", now, () => EMPTY);
export const useGateway = () => useSyncExternalStore(LIVE ? (f) => onBase(f, "admin") : subscribe, shown, () => EMPTY);

const wait = () => new Promise((r) => setTimeout(r, 600)), tail = (v) => `•••${v.trim().slice(-4)}`;
const check = (senha) => { if (!senha) fail("pede-senha", "Digite a sua senha."); if (senha === WRONG) fail("senha-incorreta", "Senha incorreta."); };
/** Os três que precisam dizer sim. [id, nome, pergunta] */
export const OPINIONS = [["advogado", "Advogado", "Pode receber das empresas e pagar as pessoas deste jeito?"], ["contador", "Contador", "O CNPJ e os impostos estão certos para isso?"], ["gateway", "Efí", "Aceitou o nosso uso por escrito?"]];
/** Demonstração: um Client ID que termina assim faz o teste falhar, para dar para ver como fica. */
export const FAILS = "erro";
export const REFUSED = "A Efí não aceitou os dados. Confira o Client ID, o Client Secret e o certificado.";
/** O teste vale por um tempo, que é regra. */
export const testOk = (g, at = Date.now()) => (LIVE && g.teste?.vale === false ? false : !!g.teste?.ok) && at - new Date(g.teste.em) < rulesNow().values.GATEWAY_TEST_HOURS * 36e5;
/** Só a API sabe destes: o primeiro aviso da Efí, a comissão e a fatura. Os outros a tela já conta passo a passo. */
const ONLY_API = ["avisos", "comissao", "fatura"];
/** O que ainda falta para ligar, em frases. Vazio: pode ligar. */
export const missing = (g) => [!g.dados && "Preencher os dados da Efí", !g.certificado && "Enviar o certificado", g.certificado && new Date(g.certificado.ate) < new Date() && "Trocar o certificado, que venceu", !testOk(g) && "Testar a conexão", LIVE && !g.conta?.vale && "Começar a usar estes dados", ...(g.falta ?? []).filter((f) => ONLY_API.includes(f.id)).map((f) => f.texto.replace(/\.$/, "")), ...OPINIONS.map(([id, n]) => g.pareceres[id]?.ok !== true && `Registrar o “sim”: ${n}`)].filter(Boolean);

async function saveGatewayHere({ clientId, clientSecret, chavePix, chaveComissao, reserva, senha }) {
  await wait(); check(senha);
  if (![clientId, clientSecret, chavePix].every((v) => v?.trim().length >= 4)) fail("falta", "Preencha os três dados.");
  save({ ...now(), dados: { clientId: tail(clientId), clientSecret: tail(clientSecret), chavePix: tail(chavePix), ...(chaveComissao?.trim() && { chaveComissao: tail(chaveComissao) }), reserva }, teste: null });
}
/** Só o nome e a validade: o arquivo não é lido nem guardado na demonstração. */
async function saveCertificateHere({ nome, senha }) {
  await wait(); check(senha);
  if (!/\.p12$/i.test(nome)) fail("certificado", "O certificado da Efí termina em .p12. Baixe de novo no site dela.");
  save({ ...now(), certificado: { nome, ate: new Date(Date.now() + YEAR).toISOString() }, teste: null });
}
async function testGatewayHere() {
  await wait(); const g = now();
  if (!g.dados || !g.certificado) fail("falta", "Preencha os dados e envie o certificado antes de testar.");
  const ok = !g.dados.clientId.toLowerCase().endsWith(FAILS);
  save({ ...g, teste: { ok, em: new Date().toISOString() } });
  return ok;
}
async function saveOpinionHere({ quem, ok, senha }) { await wait(); check(senha); const g = now(); save({ ...g, pareceres: { ...g.pareceres, [quem]: { ok, em: new Date().toISOString() } } }); }
export const saveGateway = link("saveGateway", saveGatewayHere);
export const saveCertificate = link("saveCertificate", saveCertificateHere);
export const testGateway = link("testGateway", testGatewayHere);
export const saveOpinion = link("saveOpinion", saveOpinionHere);
/** Só a chave que recebe a comissão, sem digitar o resto de novo. */
async function saveShareKeyHere({ chaveComissao, senha }) { await wait(); check(senha); const g = now(); save({ ...g, dados: { ...g.dados, chaveComissao: tail(chaveComissao) }, teste: null }); }
/** Apaga os dados e o certificado. Com o automático ligado, a primeira vez é recusada, e a tela pede para confirmar. */
async function turnOffGatewayHere({ senha, mesmoAssim }) {
  await wait(); check(senha);
  if (rulesNow().values.MONEY_MODE === "automatico" && !mesmoAssim) fail("em-uso", "O modo automático está ligado. Sem estes dados, recargas e Pix param até você pôr outros. Confirme para desligar mesmo assim.", 409);
  save({ ...EMPTY, pareceres: now().pareceres });
}
export const saveShareKey = link("saveShareKey", saveShareKeyHere), turnOffGateway = link("turnOffGateway", turnOffGatewayHere);
/** Só com a API: pôr os dados para valer e pedir de novo os avisos. Nenhum dos dois liga o automático. */
const onlyLive = async () => fail("nao-ligado", "Esta parte só existe com o sistema ligado.", 501);
export const useThisGateway = link("useThisGateway", onlyLive), askNotices = link("askNotices", onlyLive);
