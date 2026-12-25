import { justQueued } from "@/lib/outbox";

/** Aviso curto no rodapé da tela. Quem mostra é o AppShell. Feito sem internet, não afirma que a outra parte já sabe. */
export const notify = (text) => window.dispatchEvent(new CustomEvent("aviso", { detail: justQueued() ? "Guardado. Enviamos quando a internet voltar." : text }));

/** Para o que só vale com a resposta na hora. Sem internet, explica e devolve false. */
export function needNet() {
  if (navigator.onLine) return true;
  notify("Sem internet. Nada mudou. Tente de novo quando a conexão voltar.");
  return false;
}
