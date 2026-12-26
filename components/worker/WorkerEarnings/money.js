/** O dinheiro da pessoa, com as contas de lib/worker. O Início e Ganhos leem daqui: os dois mostram sempre os mesmos números. */
import { agreed, time } from "@/lib/missions";
import { earnings, isSending, mineOf, payWeeks, received, settledOnly, total } from "@/lib/worker";
import { workOf } from "./hours";

export default function moneyOf(data, settings, canAdvance) {
  const { items: raw, ...sums } = earnings(data), pixes = received(data);
  const items = raw.map((i) => ({ ...i, ...workOf(i, data.missions) }));
  const booked = mineOf(data.missions).filter(({ m, me }) => !m.canceled && ["reservada", "confirmada", "presente"].includes(me.status)).map(({ m, me }) => ({ key: m.id, role: m.role, place: m.place, date: m.date, pay: agreed(m, me) * m.rate, when: time(m), note: m.bonus > 0 ? `Com ${m.bonus}% de adicional` : "" }));
  return {
    // Conta desativada: vê tudo e recebe o que falta, mas a API não aceita mudança nenhuma.
    off: settings.conta === "desativada",
    canAdvance,
    // O que terminou com desconto também fica na lista, com o motivo.
    ...sums, holds: [...(data.holds || []), ...(data.descontados || [])], items, failed: data.falhou || null,
    // Valor retido fica fora: não entra no Pix nem pode ser antecipado.
    confirmed: items.filter((i) => !i.waiting && !i.held),
    checking: items.filter((i) => i.waiting && !i.held),
    booked, reserved: total(booked),
    pixes,
    // Recebido é só o que já saiu: o Pix que espera o envio aparece na lista, fora das somas.
    sent: settledOnly(pixes), sending: pixes.filter(isSending).reduce((t, p) => t + p.total, 0),
    weeks: payWeeks(data),
  };
}
