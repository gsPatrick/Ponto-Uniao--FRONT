/**
 * GET:  chave pública, para o aparelho se registrar.
 * POST: envia um exemplo para o próprio aparelho que pediu. O texto sai da nossa
 *       lista, nunca de quem chama. Nada é guardado.
 */
import { NextResponse } from "next/server";
import { compose } from "@/lib/push/compose";
import { SAMPLES } from "@/lib/push/messages";
import { keys, send, valid } from "@/lib/push/send";

export const dynamic = "force-dynamic";
const WAIT = 5000; // tempo de fechar o aplicativo e ver o aviso chegar
const MINUTE = 60000;
const LIMIT = 5;
const recent = new Map(); // aparelho -> horários do último minuto
const no = (error, status) => NextResponse.json({ error }, { status });

function tooMany(id) {
  const now = Date.now();
  for (const [k, list] of recent) if (now - list.at(-1) > MINUTE) recent.delete(k);
  const list = (recent.get(id) || []).filter((t) => now - t < MINUTE);
  if (list.length >= LIMIT) return true;
  recent.set(id, [...list, now]);
  return false;
}

export function GET() {
  const k = keys();
  return k ? NextResponse.json({ chave: k.pub }, { headers: { "Cache-Control": "no-store" } }) : no("desligado", 503);
}

export async function POST(request) {
  if (!keys()) return no("desligado", 503);
  const { sub, area, kind } = await request.json().catch(() => ({}));
  if (!Object.hasOwn(SAMPLES, String(area)) || !SAMPLES[area].includes(kind) || !valid(sub)) return no("invalido", 400);
  if (tooMany(sub.endpoint)) return no("muitos", 429);
  await new Promise((r) => setTimeout(r, WAIT));
  const result = await send(sub, compose(area, kind, { origin: request.headers.get("origin") || new URL(request.url).origin, badge: 1, test: true }), { ttl: 60 });
  return result === "enviado" ? NextResponse.json({ ok: true }) : no(result, result === "sumiu" ? 410 : 502);
}
