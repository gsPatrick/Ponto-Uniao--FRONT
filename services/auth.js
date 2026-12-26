/**
 * Acesso. Com NEXT_PUBLIC_API=sim, fala com a API; sem isso, responde com dados de exemplo.
 * As telas só conhecem estas funções.
 */
import { api, areaOnApi, LIVE } from "@/lib/api";

export const DEMO = !LIVE;
export const DEMO_CODE = "123456";
export const DEMO_OLD = "000000"; // um código que já venceu

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const refuse = (code, status, message, extra) => Object.assign(new Error(message), { code, status, ...extra });
/** Na demonstração, estes e-mails mostram cada resposta da entrada. */
export const DEMO_MAIL = { two: "duas@exemplo.com", steps: "etapas@exemplo.com", off: "suspensa@exemplo.com", left: "saiu@exemplo.com", taken: "ocupado@exemplo.com" };

/** Conta de admin da demonstração. Não aparece em nenhuma tela: a entrada é a mesma de todos, e quem não tem a conta não deve saber que ela existe. */
export const DEMO_ADMIN = "admin@exemplo.com";
const isAdmin = (email) => email?.trim().toLowerCase() === DEMO_ADMIN;
const AREAS = { autonomo: "autonomo", empresa: "empresa", equipe: "admin" };
const lost = () => Object.assign(new Error("Não deu certo. Tente de novo."), { code: "resposta-invalida" });
/** A resposta de quem entrou, com o nome que a tela usa. Resposta vazia ou área que a tela não conhece é falha: nunca "Você entrou". */
export function named(me) {
  if (me?.duasEtapas || me?.confirmarEmail) return me;
  if (Array.isArray(me?.escolher)) { const escolher = me.escolher.filter((a) => a === "autonomo" || a === "empresa"); if (escolher.length) return { escolher }; }
  if (!AREAS[me?.tipo]) throw lost();
  return { ...me, tipo: AREAS[me.tipo] };
}
/** Falha de rede ou da API na conferência automática: a tela pergunta de novo sozinha. */
const again = (e) => { if (!e.status || e.status >= 500) e.wait ??= 5000; throw e; };
const texts = (o, ...keys) => Object.fromEntries(keys.map((k) => [k, typeof o?.[k] === "string" ? o[k] : ""]));

/** Devolve quem entrou, { duasEtapas }, { confirmarEmail } ou { escolher: [áreas] }. Na demonstração, quase sempre nada. */
export async function login({ email, password, app }) {
  if (LIVE) return named(await api("POST", "/acesso/entrar", { email, senha: password, ...(app && { tipo: areaOnApi(app) }) }));
  await wait(1100);
  const mail = email?.trim().toLowerCase();
  if (isAdmin(mail) && (!app || app === "admin")) return { duasEtapas: true }; // a conta de admin sempre pede o código
  if (app === "admin") throw refuse("senha-incorreta", 401, "E-mail ou senha incorretos.");
  if (mail === DEMO_MAIL.two) return app ? { tipo: app, email: mail, destino: "area" } : { escolher: ["autonomo", "empresa"] };
  if (mail === DEMO_MAIL.steps) return { duasEtapas: true };
  if (mail === DEMO_MAIL.off) throw refuse("conta-suspensa", 403, "Sua conta foi inativada a seu pedido e está em análise. Fale com o suporte.");
  if (mail === DEMO_MAIL.left) throw refuse("sem-empresa", 403, "Você não tem mais acesso a esta empresa. Se foi engano, peça outro convite a quem cuida da conta.");
  return {};
}
export const logout = (area) => { if (LIVE) api("POST", "/acesso/sair", null, { area, keepalive: true }).catch(() => {}); };
/** CPF de teste que já tem conta. Na API, limitar tentativas: a resposta revela quem é cliente. */
export const DEMO_CPF = "529.982.247-25";
export const DEMO_TAKEN = "111.444.777-35";
/** CPF de teste de uma conta suspensa que pediu para sair. */
export const DEMO_OFF = "390.533.447-05";
/** Exemplo oficial do formato com letras; não é de nenhuma empresa. */
export const DEMO_TAKEN_CNPJ = "12.ABC.345/01DE-35";
export const CPF_TAKEN = "Este CPF já tem conta.";
export const CNPJ_TAKEN = "Este CNPJ já tem conta.";

/** Poucas consultas por minuto, para ninguém testar números em série. Vale mesmo é na API; aqui é a tela. */
const TRIES = 5;
const WINDOW = 60000;
let asked = [];
function limit(value) {
  const now = Date.now();
  asked = asked.filter((a) => now - a.at < WINDOW);
  if (asked.some((a) => a.value === value)) return;
  if (asked.length >= TRIES) throw Object.assign(new Error("Muitas tentativas. Espere um minuto."), { wait: WINDOW - (now - asked[0].at) + 100 });
  asked.push({ value, at: now });
}
/** Chamado assim que o CPF fica completo. */
export async function checkCpf(cpf) {
  if (LIVE) return void (await api("POST", "/acesso/cpf", { cpf }).catch(again));
  limit(cpf);
  await wait(600);
  if (cpf === DEMO_TAKEN) throw new Error(CPF_TAKEN);
  if (cpf === DEMO_OFF) throw new Error("A conta deste CPF está suspensa. Para resolver, fale com o suporte.");
}
/** Diz se o CNPJ está livre e devolve os dados públicos da empresa; null se a consulta estiver fora do ar. */
export async function checkCnpj(cnpj) {
  if (LIVE) {
    const r = await api("POST", "/acesso/cnpj", { cnpj }).catch((e) => { if (e.status >= 500 || e.code === "resposta-invalida") return null; return again(e); }); // sem a consulta, a pessoa escreve o nome
    return r?.razao ? { ...r, ...texts(r, "razao", "fantasia", "atividade"), endereco: texts(r.endereco, "cep", "rua", "numero", "complemento", "bairro", "cidade", "uf") } : null;
  }
  limit(cnpj);
  if (cnpj === DEMO_TAKEN_CNPJ) { await wait(600); throw new Error(CNPJ_TAKEN); }
  let res;
  try { res = await fetch(`/api/cnpj/${cnpj.replace(/\W/g, "")}`); } catch { return null; }
  if (res.status === 404) throw new Error("A Receita não tem este CNPJ. Confira os números.");
  if (!res.ok) return null;
  const company = await res.json();
  if (!company.ativa) throw new Error(`Na Receita, esta empresa está ${company.situacao || "inativa"}.`);
  return company;
}
export async function register({ kind, cpf, cnpj, name, email, password, acceptedVersion }) {
  if (LIVE) return api("POST", "/acesso/cadastro", { tipo: kind, nome: name.trim(), email, senha: password, aceite: acceptedVersion, ...(cpf ? { cpf } : { cnpj }) });
  await wait(1100);
  if (email.trim().toLowerCase() === DEMO_MAIL.taken) throw refuse("email-ocupado", 409, "Este e-mail já tem conta. Entre ou recupere a senha.", { campo: "email" });
  if (cpf === DEMO_TAKEN) throw new Error(CPF_TAKEN);
  if (cnpj === DEMO_TAKEN_CNPJ) throw new Error(CNPJ_TAKEN);
}
const USE = { senha: "senha", duasEtapas: "duasEtapas" };
export async function sendCode({ email, reason = "senha", app }) {
  if (LIVE) return api("POST", "/acesso/codigo", { email, uso: USE[reason] || "cadastro", ...(app && { tipo: areaOnApi(app) }) });
  await wait(900);
}
let permit = ""; // vale só para criar a senha nova, logo depois do código
export async function verifyCode({ email, code, reason, app }) {
  if (LIVE) {
    const r = await api("POST", "/acesso/codigo/conferir", { email, uso: USE[reason] || "cadastro", code, ...(app && { tipo: areaOnApi(app) }) });
    permit = r.permissao || "";
    if (USE[reason] !== "senha") return named(r);
    if (!permit) throw lost(); // sem o passe, a senha nova não seria aceita
    return r;
  }
  await wait(800);
  if (code === DEMO_OLD) throw refuse("codigo-venceu", 410, "Este código não vale mais. Peça outro.");
  if (code !== DEMO_CODE) throw refuse("codigo-incorreto", 400, "Código incorreto. Confira os números e tente de novo.");
  if (reason === "duasEtapas" && isAdmin(email)) return { tipo: "admin", email: DEMO_ADMIN, destino: "area" };
}
export async function resetPassword({ password }) {
  if (LIVE) { await api("POST", "/acesso/senha", { permissao: permit, senha: password }); permit = ""; return; }
  await wait(1000);
}

/** Até o login ser real, este aparelho lembra se o último cadastro foi de empresa. */
const KIND = "ponto.tipo";
export const keepKind = (kind) => { try { localStorage.setItem(KIND, kind); } catch {} };
export const lastKind = () => { try { return localStorage.getItem(KIND) === "empresa" ? "empresa" : "autonomo"; } catch { return "autonomo"; } };
