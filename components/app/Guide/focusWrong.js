/** Leva a pessoa ao primeiro campo que falta ou, sem nenhum, ao aviso. Espera a tela marcar os erros. */
export const focusWrong = (root) => requestAnimationFrame(() => requestAnimationFrame(() => {
  const el = root?.querySelector('[aria-invalid="true"], [data-falta]') ?? root?.querySelector('[role="alert"]:not(:empty)');
  (el?.matches("input") ? el : el?.querySelector("button, select, input"))?.focus({ preventScroll: true });
  el?.scrollIntoView({ block: "center" });
}));
export const leftText = (n) => (n === 1 ? "Falta 1 campo. Veja o que está em vermelho." : `Faltam ${n} campos. Veja os que estão em vermelho.`);
