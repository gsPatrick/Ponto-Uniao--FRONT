/** Recebe de um aparelho os avisos com hora marcada dele. O texto é da nossa lista; daqui só vêm os dados da missão. */
import { NextResponse } from "next/server";
import { plan } from "@/lib/push/agenda";
import MESSAGES from "@/lib/push/messages";
import { keys, valid } from "@/lib/push/send";

export const dynamic = "force-dynamic";
const TIMED = { autonomo: ["presenca", "lembrete"], empresa: ["vagas"] };
const FIELDS = ["role", "when", "place", "unit", "left"];
const MOST = 40;
const BYTES = 40000;
const MONTHS = 120 * 86400000;
const no = (error, status) => NextResponse.json({ error }, { status });
const text = (v, max) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").slice(0, max);

export async function POST(request) {
  if (!keys()) return no("desligado", 503);
  const raw = await request.text();
  if (raw.length > BYTES) return no("grande", 413);
  let body;
  try { body = JSON.parse(raw); } catch { return no("invalido", 400); }
  const { sub, area, items } = body || {};
  const now = Date.now();
  if (!Object.hasOwn(TIMED, String(area)) || !valid(sub) || !Array.isArray(items) || items.length > MOST) return no("invalido", 400);
  if (!items.every((i) => TIMED[area].includes(i?.kind) && MESSAGES[area][i.kind] && Number.isFinite(i.at) && i.at > now - 60000 && i.at < now + MONTHS)) return no("invalido", 400);
  const clean = items.map((i) => ({ id: text(i.id, 80), kind: i.kind, at: i.at, mission: text(i.mission, 60), data: Object.fromEntries(FIELDS.map((f) => [f, text(i.data?.[f], 60)])) }));
  return plan({ sub, area, origin: request.headers.get("origin") || new URL(request.url).origin, items: clean }) ? NextResponse.json({ ok: true, marcados: clean.length }) : no("cheio", 507);
}
