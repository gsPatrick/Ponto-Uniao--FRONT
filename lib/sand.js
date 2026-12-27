/**
 * Desfaz cartões em areia: o cartão some da esquerda para a direita, e os grãos, com as cores dele, voam e apagam.
 * els: os cartões. host: onde a tela dos grãos entra; em uma folha, o <dialog>, que fica acima da página. Devolve uma promessa, que sempre termina.
 */
const FLY = 760, SWEEP = 460, NEXT = 70, GRAINS = 13000, EDGE = 0.16;
const calm = () => document.documentElement.dataset.movimento === "menos" || matchMedia("(prefers-reduced-motion: reduce)").matches;
const box = (r, o) => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });
/** Onde há texto e desenho, para o grão nascer com a cor certa. */
function inks(el, origin) {
  const out = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), range = document.createRange();
  while (walk.nextNode()) { range.selectNodeContents(walk.currentNode); const color = getComputedStyle(walk.currentNode.parentElement).color; for (const r of range.getClientRects()) out.push({ ...box(r, origin), color, part: 0.45 }); }
  for (const s of el.querySelectorAll("svg")) out.push({ ...box(s.getBoundingClientRect(), origin), color: getComputedStyle(s).color, part: 0.4 });
  return out;
}
export default function sand(els, host) {
  if (!els.length || calm()) return Promise.resolve();
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
  if (!pen) return Promise.resolve();
  canvas.setAttribute("aria-hidden", "true"); canvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100dvh;pointer-events:none;z-index:9";
  host.append(canvas);
  const origin = canvas.getBoundingClientRect(), sharp = Math.min(devicePixelRatio || 1, 2);
  canvas.width = origin.width * sharp; canvas.height = origin.height * sharp; pen.scale(sharp, sharp);
  const cards = els.map((el) => ({ el, ...box(el.getBoundingClientRect(), origin) })).filter((c) => c.y < origin.height && c.y + c.h > 0);
  const step = Math.max(3, Math.sqrt(cards.reduce((n, c) => n + c.w * c.h, 0) / GRAINS)), accent = getComputedStyle(host).getPropertyValue("--accent").trim(), grains = [];
  cards.forEach((c, i) => {
    const ground = getComputedStyle(c.el).backgroundColor, marks = inks(c.el, origin);
    for (let x = c.x; x < c.x + c.w; x += step) for (let y = c.y; y < c.y + c.h; y += step) {
      const on = marks.find((m) => x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h), dice = Math.random();
      grains.push({ x, y, color: on && dice < on.part ? on.color : dice > 0.965 && accent ? accent : ground, at: i * NEXT + ((x - c.x) / c.w) * SWEEP + Math.random() * 90, dx: 26 + Math.random() * 90, dy: -18 - Math.random() * 74, wave: Math.random() * 6.3, size: step * (0.55 + Math.random() * 0.5) });
    }
  });
  grains.sort((a, b) => (a.color < b.color ? -1 : a.color > b.color ? 1 : 0)); // menos trocas de cor
  const total = (cards.length - 1) * NEXT + SWEEP + 90 + FLY, wipe = (el, p) => { const v = `linear-gradient(90deg, transparent ${p * 100}%, #000 ${(p + EDGE) * 100}%)`; el.style.webkitMaskImage = v; el.style.maskImage = v; };
  return new Promise((done) => {
    const end = () => { clearTimeout(guard); canvas.remove(); els.forEach((el) => { el.style.opacity = 0; }); done(); }, guard = setTimeout(end, total + 900); // aba escondida não anda
    let start;
    const frame = (now) => {
      if (!canvas.isConnected) return;
      start ??= now; const t = now - start;
      cards.forEach((c, i) => wipe(c.el, Math.min(1, Math.max(-EDGE, (t - i * NEXT) / SWEEP * (1 + EDGE) - EDGE))));
      pen.clearRect(0, 0, origin.width, origin.height);
      let color;
      for (const g of grains) {
        const p = (t - g.at) / FLY; if (p <= 0 || p >= 1) continue;
        const out = 1 - (1 - p) ** 2, s = g.size * (1 - p * 0.6); if (g.color !== color) { color = g.color; pen.fillStyle = color; }
        pen.globalAlpha = 1 - p * p; pen.fillRect(g.x + g.dx * out + Math.sin(p * 5 + g.wave) * 7 * p, g.y + g.dy * out, s, s);
      }
      if (t < total) requestAnimationFrame(frame); else end();
    };
    requestAnimationFrame(frame);
  });
}
