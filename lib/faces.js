/** Retratos desenhados para as pessoas de exemplo; quem usa este aparelho aparece com a própria foto. */
import { ME } from "@/services/missions";
import { workerStore } from "@/services/settings";

const SKIN = ["#f3c9a5", "#c98d62", "#8a5836", "#e2ab80", "#6b4128"];
const HAIR = ["#2b1b14", "#4a2c1a", "#15110f", "#7a4a22"];
const SHIRT = ["#ff7a2f", "#0b1f5c", "#ffffff", "#ffcf5c"];
const BACK = ["#c9d5f5", "#ffd9c2", "#dfe6f8", "#ffe9b3"];
const CUTS = [
  '<path d="M27 45c-3-22 9-31 23-31s26 9 23 31c-3-10-8-15-13-17-9 4-20 4-26 3-4 3-6 8-7 14z"/>',
  '<path d="M22 72c-4-40 6-59 28-59s32 19 28 59c-6 2-9 1-10-2l2-32c-9-1-15-4-19-9-4 5-11 8-20 9l2 32c-2 3-6 4-11 2z"/>',
  '<path d="M28 42c-2-18 8-28 22-28s24 10 22 28c-4-9-10-13-22-13s-18 4-22 13z"/><circle cx="50" cy="11" r="9"/>',
  '<circle cx="30" cy="30" r="11"/><circle cx="41" cy="20" r="12"/><circle cx="57" cy="19" r="12"/><circle cx="69" cy="29" r="11"/>',
];
export function face(name) {
  const n = [...name].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 9973, 7);
  const [skin, hair, shirt, back] = [SKIN[n % 5], HAIR[(n >> 2) % 4], SHIRT[(n >> 3) % 4], BACK[(n >> 5) % 4]];
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200"><rect width="100" height="100" fill="${back}"/><path d="M12 104c0-24 16-32 38-32s38 8 38 32z" fill="${shirt}"/><path d="M41 58h18v17c-4 7-14 7-18 0z" fill="${skin}"/><ellipse cx="50" cy="44" rx="20" ry="23" fill="${skin}"/><g fill="${hair}">${CUTS[(n >> 1) % 4]}</g><circle cx="42" cy="46" r="2.2" fill="#15110f"/><circle cx="58" cy="46" r="2.2" fill="#15110f"/><path d="M42 55q8 7 16 0" fill="none" stroke="#15110f" stroke-width="2.2" stroke-linecap="round"/></svg>`)}`;
}
/** Quem excluiu a conta fica sem foto. `foto` definida, mesmo vazia, é a resposta de quem sabe; sem ela, o retrato de exemplo. */
export function photoOf(p) {
  if (p.gone) return "";
  if (p.foto !== undefined) return p.foto;
  if (p.id !== ME) return face(p.name);
  const { foto, fotoLojas } = workerStore.get();
  return fotoLojas ? foto : "";
}
