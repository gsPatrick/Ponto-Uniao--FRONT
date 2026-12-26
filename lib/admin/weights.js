/** Três pesos que somam 100. O escolhido vai para `value`; a diferença sai do maior dos outros e, se não bastar, do que sobrar. */
export function spread(now, i, value) {
  const next = [...now]; next[i] = Math.min(100, Math.max(0, Math.round(value)));
  let left = 100 - next.reduce((a, b) => a + b, 0);
  for (const k of [0, 1, 2].filter((x) => x !== i).sort((a, b) => now[b] - now[a])) { const v = Math.min(100, Math.max(0, next[k] + left)); left -= v - next[k]; next[k] = v; }
  return next;
}
