/**
 * Janela que só fecha respondendo. Impedir o cancelamento não basta: no segundo Esc seguido, ou no "voltar" do Android,
 * o navegador fecha assim mesmo. Então ela abre de novo, com o que já foi escrito.
 */
export const locked = {
  onCancel: (e) => e.preventDefault(),
  onKeyDown: (e) => { if (e.key === "Escape" && e.target.closest("dialog") === e.currentTarget) e.preventDefault(); },
  onClose: ({ currentTarget: el }) => { if (el.isConnected && !el.open) el.showModal(); },
};
