/** Regras de um cadastro a partir dos seus campos. Cada regra recebe o valor e o rascunho inteiro. */
export function makeKit(FIELDS) {
  /** Valor do campo; se nunca foi mexido, o do cadastro (from). */
  const valueOf = (id, d) => d[id] ?? d[FIELDS[id].from];
  const okField = (id, d) => FIELDS[id].rule(valueOf(id, d), d);
  const filesOf = (s, d) => (typeof s.files === "function" ? s.files(d) : s.files || []);
  /** files: { papel: true } do que já foi enviado. */
  const okStep = (s, d, files) => s.fields.every((id) => okField(id, d)) && filesOf(s, d).every((f) => files[f]);
  return { FIELDS, valueOf, okField, okStep, filesOf };
}
