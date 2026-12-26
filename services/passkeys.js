/**
 * Entrar com o rosto ou a digital (chaves de acesso, WebAuthn). O aparelho confere
 * a pessoa e só devolve uma assinatura: rosto e digital nunca chegam aqui.
 * Em demonstração, o pedido do aparelho é real, mas nada é conferido por um servidor.
 */
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { api, areaOnApi, LIVE } from "@/lib/api";

const KNOWN = "ponto.rosto."; // a chave deste aparelho, por área
const DEMO = "ponto.rosto.demo";
const FRESH = 8 * 60000; // a pergunta da API vale 10 minutos
const read = (k, none) => { try { return JSON.parse(localStorage.getItem(k)) ?? none; } catch { return none; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const random = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");

/** O aparelho tem leitor de rosto ou digital, pronto para usar? */
export async function canUse() {
  if (typeof window === "undefined" || !window.PublicKeyCredential || /^[\d.]+$/.test(location.hostname)) return false;
  return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false);
}
/** O nome que a pessoa conhece no aparelho dela. */
export function readerName() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "Face ID ou Touch ID";
  if (/Macintosh/.test(ua)) return "Touch ID";
  if (/Windows/.test(ua)) return "Windows Hello";
  return "rosto ou digital";
}
export const isKnown = (area) => (area ? [area] : ["autonomo", "empresa"]).some((a) => !!read(KNOWN + a, ""));
/** Esta é a chave que está neste aparelho? */
export const isHere = (area, key) => read(KNOWN + area, "") === key.credencial;
const know = (area, credencial) => { try { if (credencial) write(KNOWN + area, credencial); else localStorage.removeItem(KNOWN + area); } catch {} };

/** Traduz a recusa do aparelho. `quiet`: a pessoa só fechou a janela. */
function explain(e) {
  const name = e.cause?.name || e.name;
  if (e.code && !e.cause && e.status) return e;
  if (e.code === "sem-rede") return e;
  if (name === "InvalidStateError") return Object.assign(new Error("Este aparelho já está ligado."), { code: "repetida" });
  if (name === "NotAllowedError" || name === "AbortError") return Object.assign(new Error("Não foi confirmado. Tente de novo ou use a senha."), { code: "cancelado", quiet: true });
  return Object.assign(new Error("Este aparelho não conseguiu confirmar. Use a senha."), { code: "aparelho-recusou" });
}

export async function listKeys(area) {
  const items = LIVE ? (await api("GET", "/conta/biometria", null, { area })).itens : read(DEMO, []);
  const here = read(KNOWN + area, "");
  if (here && here !== "sim" && !items.some((k) => k.credencial === here)) know(area, ""); // removida em outro lugar
  return items;
}
/** Liga neste aparelho. `senha` só quando a API pede (login antigo). */
export async function addKey(area, { name = "", senha } = {}) {
  try {
    if (LIVE) {
      const { desafio, opcoes } = await api("POST", "/conta/biometria/opcoes", { ...(senha && { senha }), ...(name && { nome: name }) }, { area });
      const made = await api("POST", "/conta/biometria", { desafio, resposta: await startRegistration({ optionsJSON: opcoes }) }, { area });
      know(area, made.credencial);
      return made;
    }
    const all = read(DEMO, []);
    const res = await startRegistration({ optionsJSON: {
      challenge: random(), rp: { id: location.hostname, name: "Ponto União" }, user: { id: random(), name: name || "demonstração", displayName: name || "Demonstração" },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], timeout: 120000, attestation: "none",
      excludeCredentials: all.map((k) => ({ id: k.credencial, type: "public-key" })), authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "required", userVerification: "required" },
    } });
    const made = { id: res.id, credencial: res.id, nome: "Este aparelho", desde: new Date().toISOString(), usadaEm: null };
    write(DEMO, [made, ...all]);
    know(area, made.credencial);
    return made;
  } catch (e) {
    const said = explain(e);
    if (said.code === "repetida" && !read(KNOWN + area, "")) know(area, "sim"); // o aparelho tem, mas não diz qual
    throw said;
  }
}
/** Avisa o aparelho para tirar a chave velha da lista dele, onde isso já existe. */
const drop = (credentialId) => PublicKeyCredential.signalUnknownCredential?.({ rpId: location.hostname, credentialId }).catch(() => {});
export async function removeKey(area, key, senha) {
  if (LIVE) await api("DELETE", `/conta/biometria/${key.id}`, senha ? { senha } : null, { area });
  else write(DEMO, read(DEMO, []).filter((k) => k.id !== key.id));
  if (isHere(area, key)) know(area, "");
  drop(key.credencial);
}

/** A pergunta já fica pronta antes do toque: o Safari só abre o Face ID logo depois dele. */
let ready = null;
export function prepare() {
  if (ready && Date.now() - ready.at < FRESH) return ready.ask;
  const ask = LIVE ? api("POST", "/acesso/biometria/opcoes") : Promise.resolve({ opcoes: { challenge: random(), rpId: location.hostname, userVerification: "required", timeout: 120000 } });
  ready = { at: Date.now(), ask };
  ask.catch(() => { ready = null; });
  return ask;
}
/** auto: só mostra a chave na sugestão do teclado, sem abrir nada. Devolve o mesmo que o login. */
export async function enterWithKey({ area = "", auto = false } = {}) {
  try {
    const { desafio, opcoes } = await prepare();
    ready = null; // cada pergunta vale uma vez
    const res = await startAuthentication({ optionsJSON: opcoes, useBrowserAutofill: auto });
    if (!LIVE) {
      if (!read(DEMO, []).some((k) => k.credencial === res.id)) { drop(res.id); throw Object.assign(new Error("Este aparelho foi removido da conta. Entre com a senha."), { status: 401, code: "chave-removida" }); }
      return {};
    }
    try {
      const me = await api("POST", "/acesso/biometria", { desafio, resposta: res, ...(area && { tipo: areaOnApi(area) }) }), mine = me?.tipo === "equipe" ? { ...me, tipo: "admin" } : me;
      know(mine.tipo, res.id);
      return mine;
    } catch (e) {
      if (e.code === "chave-removida") { drop(res.id); if (area) know(area, ""); }
      throw e;
    }
  } catch (e) { throw explain(e); }
}
export const canAutofill = () => window.PublicKeyCredential?.isConditionalMediationAvailable?.().catch(() => false) ?? Promise.resolve(false);
