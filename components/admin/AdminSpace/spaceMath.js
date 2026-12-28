/** Contas da tela de espaço. */
export function percent(n, of) { const p = of > 0 ? (n / of) * 100 : 0; return p > 0 && p < 1 ? "menos de 1%" : `${Math.round(p)}%`; }
/** Quanto o espaço grátis ainda dura, pelo que entrou nos últimos meses inteiros. Vazio quando ainda não dá para saber. */
export function howLong({ bytes, meses }, free) {
  const full = meses.slice(0, -1).filter((m) => m.bytes > 0).slice(-3), pace = full.reduce((n, m) => n + m.bytes, 0) / full.length;
  if (!full.length || bytes >= free) return "";
  const n = Math.floor((free - bytes) / pace);
  return n < 1 ? "No ritmo de agora, o espaço grátis acaba em menos de um mês." : `No ritmo de agora, o espaço grátis dura mais ${n > 24 ? "de 2 anos" : n === 1 ? "1 mês" : `${n} meses`}.`;
}
