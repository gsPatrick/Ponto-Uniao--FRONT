/** Teste pulado conta como falha, igual à API. Defeito adiado não reprova, mas aparece com o motivo e em quantos testes. */
export default class SemPulo {
  #pulados = []; #adiados = new Map();
  onTestEnd(teste, r) {
    if (r.status === "skipped") this.#pulados.push(teste.titlePath().filter(Boolean).join(" > "));
    for (const a of r.annotations ?? teste.annotations) if (a.type === "adiado") this.#adiados.set(a.description, (this.#adiados.get(a.description) ?? 0) + 1);
  }
  onEnd({ status }) {
    if (this.#adiados.size) console.log(`\nAdiado, sem reprovar:\n${[...this.#adiados].map(([motivo, n]) => `${n} ${n > 1 ? "testes" : "teste"}: ${motivo}`).join("\n")}`);
    if (!this.#pulados.length || status === "interrupted") return;
    console.log(`\n✖ ${this.#pulados.length} não rodaram:\n${this.#pulados.join("\n")}`);
    return { status: "failed" };
  }
}
