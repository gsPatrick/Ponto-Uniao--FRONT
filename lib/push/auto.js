/**
 * Avisos automáticos do aparelho.
 * news():   o que acabou de acontecer, a partir da mesma lista do sino.
 * agenda(): o que tem hora marcada. Vai para o servidor, que envia mesmo com o
 *           aplicativo fechado (lib/push/agenda.js).
 * A tela bloqueada fica à vista: frase com valor em dinheiro nunca sai daqui.
 */
import { visible } from "@/components/company/CompanyTeam/state";
import { companyNotices, openSeats } from "@/lib/company";
import { addDays, byKm, dayShort, hoursUntil, iso, parse, role, time } from "@/lib/missions";
import { allowed, quiet } from "@/lib/push/messages";
import { available, matches, mineOf, notices } from "@/lib/worker";
import { configNow } from "@/services/config";
import { rulesOf } from "@/services/rules";

const HOUR = 36e5;
const MOST = 40;
const bare = (text) => text.split(/(?<=\.)\s+/).filter((s) => !s.includes("R$")).join(" ") || "Toque para ver.";
/** Começo do id no sino → tipo de aviso. O que não está aqui fica só no sino. Presença e vagas em aberto têm hora: vão pela agenda. */
const KINDS = {
  autonomo: [[/^problema-/, "responder"], [/^cancelada-/, "cancelada"], [/^horas-.*-true$/, "horas"], [/^pago-/, "pix"], [/^vaga-/, "perto"], [/^abriu-/, "abriu"], [/^e\d/, "evento"]],
  empresa: [[/^e\d/, "evento"], [/^c/, "chegou"], [/^[ahs]/, "horas"], [/^l/, "limite"], [/^f/, "fatura"]],
};
const PATHS = { horas: { autonomo: "/ganhos" }, pix: { autonomo: "/ganhos" }, fatura: { empresa: "/faturas" }, limite: { empresa: "/faturas" } };

export function news(area, data, s) {
  const on = { ...s, canalApp: true };
  const list = area === "autonomo" ? notices(data, on, available(data.missions).filter((m) => matches(m, on, data.worker.trainings)).sort(byKm))
    : companyNotices(visible(data.missions, on), on, data.company.invoices.find((f) => f.status !== "Paga"), data.day);
  return list.flatMap((x) => {
    const kind = KINDS[area].find(([r]) => r.test(x.id))?.[1];
    return kind ? [{ id: x.id, kind, title: x.title, body: bare(x.text), path: PATHS[kind]?.[area] ?? (x.mission ? `/missoes?missao=${encodeURIComponent(x.mission)}` : "") }] : [];
  });
}

const startOf = (m) => parse(m.date).getTime() + m.start * HOUR;
/** O dia dito de quem lê na hora do aviso, não de quando foi agendado. */
const whenAt = (m, at) => { const d = iso(new Date(at)); return `${m.date === d ? "hoje" : m.date === addDays(d, 1) ? "amanhã" : dayShort(m.date)}, ${time(m)}`; };
/** Aviso sem pressa que cairia no "Não perturbe" espera a faixa acabar. */
function shift(area, kind, s, at) {
  const d = new Date(at);
  if (allowed(area, kind, s, d.getHours(), configNow().avisos) || !quiet(s, d.getHours())) return at;
  while (quiet(s, d.getHours())) d.setHours(d.getHours() + 1, 0, 0, 0);
  return d.getTime();
}

export function agenda(area, data, s, now = Date.now()) {
  const list = [];
  const add = (kind, m, at, extra) => {
    const t = shift(area, kind, s, at);
    if (t <= now || t >= startOf(m) || !allowed(area, kind, s, new Date(t).getHours(), configNow().avisos)) return;
    list.push({ id: `${kind}-${m.id}`, kind, at: t, mission: m.id, data: { role: role(m.role).name, when: whenAt(m, t), ...extra } });
  };
  if (area === "autonomo") {
    for (const { m, me } of mineOf(data.missions)) {
      if (m.canceled || hoursUntil(m) <= 0) continue;
      if (me.status === "reservada") add("presenca", m, startOf(m) - rulesOf(me.ruleVersion, m.role).CONFIRM_FROM * HOUR);
      if (["reservada", "confirmada"].includes(me.status)) add("lembrete", m, startOf(m) - Number(s.antes) * HOUR, { place: m.place, left: s.antes === "1" ? "1 hora" : `${s.antes} horas` });
    }
  } else for (const m of visible(data.missions, s)) if (openSeats(m)) add("vagas", m, startOf(m) - 24 * HOUR, { unit: m.unit });
  return list.sort((a, b) => a.at - b.at).slice(0, MOST);
}
