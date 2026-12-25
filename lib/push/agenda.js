/**
 * Avisos com hora marcada, só no servidor. Cada aparelho manda a própria lista
 * inteira; a nova troca a antiga. Fica em .avisos/agenda.json até a API existir:
 * serve para um servidor ligado o tempo todo. Em hospedagem sem servidor fixo, ou
 * com mais de uma cópia dele, quem cuida disto precisa ser a API.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compose } from "@/lib/push/messages";
import { send } from "@/lib/push/send";

const DIR = join(process.cwd(), ".avisos");
const FILE = join(DIR, "agenda.json");
const TICK = 15000;
const LATE = 2 * 36e5; // servidor parado: aviso velho demais não sai
const TRIES = 3;
const DEVICES = 5000;

const read = () => { try { return JSON.parse(readFileSync(FILE, "utf8")); } catch { return {}; } };
function write(all) {
  if (!existsSync(DIR)) mkdirSync(DIR, { mode: 0o700 });
  writeFileSync(`${FILE}.novo`, JSON.stringify(all), { mode: 0o600 });
  renameSync(`${FILE}.novo`, FILE);
}

/** items vazio esquece o aparelho. Devolve false se não couber mais nenhum. */
export function plan({ sub, area, origin, items }) {
  const all = read();
  if (!items.length) { if (all[sub.endpoint]) { delete all[sub.endpoint]; write(all); } return true; }
  if (!all[sub.endpoint] && Object.keys(all).length >= DEVICES) return false;
  all[sub.endpoint] = { sub: { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } }, area, origin, items };
  write(all);
  return true;
}

let busy = false;
async function tick() {
  if (busy) return;
  busy = true;
  try {
    const now = Date.now();
    const due = Object.values(read()).flatMap((d) => d.items.filter((i) => i.at <= now).map((i) => [d, i]));
    await Promise.all(due.map(async ([d, i]) => {
      const message = compose(d.area, i.kind, { origin: d.origin, data: i.data, mission: i.mission });
      const result = now - i.at > LATE ? "velho" : await send(d.sub, message, { ttl: 3600 });
      const all = read(); // o aparelho pode ter mandado outra lista enquanto enviávamos
      const mine = all[d.sub.endpoint];
      if (!mine) return;
      const again = result === "falhou" && (i.tries || 0) + 1 < TRIES;
      if (result === "sumiu") delete all[d.sub.endpoint];
      else {
        mine.items = mine.items.flatMap((x) => (x.id !== i.id || x.at !== i.at ? [x] : again ? [{ ...x, tries: (x.tries || 0) + 1 }] : []));
        if (!mine.items.length) delete all[d.sub.endpoint];
      }
      write(all);
    }));
  } catch (e) { console.error("Agenda de avisos:", e.message); } finally { busy = false; }
}
export function start() {
  if (globalThis.__agenda) return;
  globalThis.__agenda = setInterval(tick, TICK);
  globalThis.__agenda.unref?.();
}
