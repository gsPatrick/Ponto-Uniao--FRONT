/** Cria as chaves de push deste ambiente em .env.local: node pwa/chaves.mjs. Trocar a chave desliga os avisos de quem já ativou. */
import { createECDH } from "node:crypto";
import { appendFileSync, existsSync, readFileSync } from "node:fs";

const FILE = ".env.local";
if (existsSync(FILE) && /^VAPID_/m.test(readFileSync(FILE, "utf8"))) { console.log("As chaves já existem. Nada mudou."); process.exit(); }
const pair = createECDH("prime256v1");
pair.generateKeys();
appendFileSync(FILE, `\n# Push. A privada nunca sai do servidor. Em produção: outras chaves e VAPID_CONTATO (https://site ou mailto:).\nVAPID_PUBLICA=${pair.getPublicKey("base64url")}\nVAPID_PRIVADA=${pair.getPrivateKey().toString("base64url").padStart(43, "A")}\n`, { mode: 0o600 });
console.log("Chaves criadas em .env.local.");
