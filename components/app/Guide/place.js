/** Contas do passeio: onde fica o foco e onde cabe o cartão, sem um cobrir o outro. Tudo em pixels da janela. */
const PAD = 8, EDGE = 16, GAP = 16;
const clamp = (n, min, max) => Math.max(min, Math.min(n, Math.max(min, max)));

/** Quanto a página precisa descer para a parte aparecer com espaço para o cartão. */
export function scrollFor(rect, card, height) {
  const both = rect.height + card.height + GAP + PAD * 2;
  return rect.top - (both + EDGE * 2 < height ? (height - both) / 2 : EDGE + PAD);
}
/** side: prefere ao lado, para não cobrir o resto do menu. rect: a parte da tela. card: { width, height }. Devolve { hole, card: { left, top } }. */
export function placeOf(rect, card, { width, height }, side = false) {
  const pad = side ? 0 : PAD; // no menu, os vizinhos ficam colados
  const left = clamp(rect.left - pad, 4, width), top = clamp(rect.top - pad, 4, height);
  const hole = { left, top, width: clamp(rect.right + pad, left, width - 4) - left, height: clamp(rect.bottom + pad, top, height - 4) - top };
  const right = hole.left + hole.width, bottom = hole.top + hole.height;
  const x = clamp(hole.left, EDGE, width - card.width - EDGE), y = clamp(hole.top, EDGE, height - card.height - EDGE);
  if (side && width - right >= card.width + GAP + EDGE) return { hole, card: { left: right + GAP, top: y } };
  if (height - bottom >= card.height + GAP + EDGE) return { hole, card: { left: x, top: bottom + GAP } };
  if (hole.top >= card.height + GAP + EDGE) return { hole, card: { left: x, top: hole.top - GAP - card.height } };
  if (width - right >= card.width + GAP + EDGE) return { hole, card: { left: right + GAP, top: y } };
  if (hole.left >= card.width + GAP + EDGE) return { hole, card: { left: hole.left - GAP - card.width, top: y } };
  // Maior que a tela: o foco encolhe e o cartão fica embaixo.
  const down = height - card.height - EDGE;
  return { hole: { ...hole, height: Math.max(48, down - GAP - hole.top) }, card: { left: x, top: down } };
}
