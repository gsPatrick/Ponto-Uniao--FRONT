/** Arquivo .ics de uma missão, para a agenda do celular ou do computador. */
import { iso, parse, role } from "@/lib/missions";

const clean = (s) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
export function missionIcs(m) {
  const day = m.date.replace(/-/g, "");
  // Aceita meia hora e missão que vira a noite.
  const hour = (h) => { const d = new Date(parse(m.date).getTime() + h * 36e5); return `${iso(d).replace(/-/g, "")}T${[d.getHours(), d.getMinutes(), 0].map((n) => String(n).padStart(2, "0")).join("")}`; };
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ponto Uniao//PT-BR", "BEGIN:VEVENT", `UID:${m.id}-${day}@ponto-uniao`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${hour(m.start)}`, `DTEND:${hour(m.start + m.hours)}`,
    `SUMMARY:${clean(`${role(m.role).name}, ${m.place}`)}`, `LOCATION:${clean([m.place, m.address || m.unit].filter(Boolean).join(", "))}`, `DESCRIPTION:${clean(m.notes)}`,
    "BEGIN:VALARM", "TRIGGER:-PT3H", "ACTION:DISPLAY", "DESCRIPTION:Sua missão começa em 3 horas", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
