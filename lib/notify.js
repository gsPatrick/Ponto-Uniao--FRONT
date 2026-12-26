import { justQueued } from "@/lib/outbox";

/** O texto como está, mesmo que algo tenha acabado de entrar na fila: uma recusa não pode virar "Guardado". */
export const show = (text) => window.dispatchEvent(new CustomEvent("aviso", { detail: text }));
const say = (text) => show(justQueued() ? "Guardado. Enviamos quando a internet voltar." : text);
let waiting = null;
/** Com a API: o próximo aviso, dado no mesmo toque, só sai se `done` der true. "Salvo" não pode aparecer antes de salvar. */
export function holdNotice(done) { waiting = done; queueMicrotask(() => { if (waiting === done) waiting = null; }); }
/** Aviso curto no rodapé da tela. Quem mostra é o AppShell. Feito sem internet, não afirma que a outra parte já sabe. */
export function notify(text) {
  const done = waiting;
  waiting = null;
  if (done) done.then((ok) => ok && say(text)); else say(text);
}

/** Para o que só vale com a resposta na hora. Sem internet, explica e devolve false. */
export function needNet() {
  if (navigator.onLine) return true;
  notify("Sem internet. Nada mudou. Tente de novo quando a conexão voltar.");
  return false;
}
