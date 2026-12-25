/**
 * Envio de push, só no servidor. Sem biblioteca: o conteúdo vai cifrado para o
 * aparelho (RFC 8291) e assinado pela chave do Ponto União (VAPID, RFC 8292).
 * O serviço do navegador (Google, Apple, Mozilla, Microsoft) só repassa: não lê.
 *
 * Quando a API existir, é ela quem guarda os aparelhos e chama send():
 *   "enviado"  o serviço aceitou
 *   "sumiu"    o aparelho saiu ou desligou os avisos: apagar o registro
 *   "falhou"   tentar de novo mais tarde
 */
import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign } from "node:crypto";

const HOSTS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/;
const HALF_DAY = 12 * 3600;
const SIZE = 4096;
const LIMIT = 3000;
const b64 = (x) => Buffer.from(x).toString("base64url");
const raw = (s) => Buffer.from(String(s), "base64url");
const derive = (key, salt, info, size) => Buffer.from(hkdfSync("sha256", key, salt, info, size));

/** Chaves do ambiente (node pwa/chaves.mjs cria as de teste). Sem elas, os avisos ficam desligados. */
export const keys = () => (process.env.VAPID_PUBLICA && process.env.VAPID_PRIVADA ? { pub: process.env.VAPID_PUBLICA, priv: process.env.VAPID_PRIVADA } : null);

/** Registro do aparelho com a forma certa e de um serviço conhecido. Sem isto, daria para usar o servidor contra outros endereços. */
export function valid(sub) {
  try {
    const url = new URL(sub.endpoint);
    const p = raw(sub.keys.p256dh);
    return url.protocol === "https:" && !url.port && HOSTS.test(url.hostname) && sub.endpoint.length < 1024 && p.length === 65 && p[0] === 4 && raw(sub.keys.auth).length === 16;
  } catch { return false; }
}

export function encrypt(text, sub, salt = randomBytes(16)) {
  const theirs = raw(sub.keys.p256dh);
  const pair = createECDH("prime256v1");
  const ours = pair.generateKeys();
  const ikm = derive(pair.computeSecret(theirs), raw(sub.keys.auth), Buffer.concat([Buffer.from("WebPush: info\0"), theirs, ours]), 32);
  const cipher = createCipheriv("aes-128-gcm", derive(ikm, salt, "Content-Encoding: aes128gcm\0", 16), derive(ikm, salt, "Content-Encoding: nonce\0", 12));
  const size = Buffer.alloc(4);
  size.writeUInt32BE(SIZE);
  return Buffer.concat([salt, size, Buffer.from([ours.length]), ours, cipher.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
}

export function token(endpoint, { pub, priv }, now = Date.now()) {
  const p = raw(pub);
  const key = createPrivateKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: b64(p.subarray(1, 33)), y: b64(p.subarray(33)), d: priv } });
  const head = b64(JSON.stringify({ typ: "JWT", alg: "ES256" }));
  const body = b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + HALF_DAY, sub: process.env.VAPID_CONTATO || "https://example.com" }));
  return `${head}.${body}.${b64(sign("sha256", Buffer.from(`${head}.${body}`), { key, dsaEncoding: "ieee-p1363" }))}`;
}

/** ttl: por quantos segundos o serviço guarda o aviso se o aparelho estiver desligado. */
export async function send(sub, message, { ttl = HALF_DAY } = {}) {
  const k = keys();
  const text = JSON.stringify(message);
  if (!k || !valid(sub) || Buffer.byteLength(text) > LIMIT) return "falhou";
  try {
    const res = await fetch(sub.endpoint, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(8000), body: encrypt(text, sub),
      headers: { Authorization: `vapid t=${token(sub.endpoint, k)}, k=${k.pub}`, "Content-Type": "application/octet-stream", "Content-Encoding": "aes128gcm", TTL: String(ttl), Urgency: message.ponto?.urgent ? "high" : "normal", Topic: b64(message.notification.tag).slice(0, 32) },
    });
    if (res.ok) return "enviado";
    if (res.status === 404 || res.status === 410) return "sumiu";
    console.error("Aviso recusado pelo serviço de push:", res.status, (await res.text()).slice(0, 200));
  } catch (e) { console.error("Aviso não saiu:", e.message); }
  return "falhou";
}
