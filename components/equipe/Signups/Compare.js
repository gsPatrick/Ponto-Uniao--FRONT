"use client";
/** Documento trocado: o novo e o aprovado antes, com a mesma medida, para achar a diferença. Cada um abre grande. */
import { useState } from "react";
import Sheet from "@/components/molecules/Sheet/Sheet";
import samples from "@/lib/samples";
import Paper from "./Paper";
import styles from "./Compare.module.css";

/** doc: { id, name }; antes: { em, dados }; dados: [[nome, valor]] do novo. */
export default function Compare({ doc, nome, dados, antes, onClose }) {
  const [big, setBig] = useState(null);
  const [sides] = useState(() => [["Novo, para analisar", dados], [`Aprovado antes, ${antes.em}`, antes.dados]].map(([title, list]) => ({ title, list, src: samples({ id: doc.id, details: list }, nome)[0].src })));
  return (
    <Sheet title={doc.name} wide onClose={onClose}>
      <p>É uma troca. Enquanto você não responde, o que este documento liberava fica parado para reservas novas.</p>
      <div className={styles.sides}>
        {sides.map((s) => (
          <figure key={s.title}><figcaption>{s.title}</figcaption>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <button type="button" onClick={() => setBig(s)}><img src={s.src} alt={`${doc.name}, ${s.title.toLowerCase()}`} /><span>Ver grande</span></button>
            <dl>{s.list.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </figure>
        ))}
      </div>
      {big && <Paper doc={{ ...doc, name: big.title }} nome={nome} dados={big.list} onClose={() => setBig(null)} />}
    </Sheet>
  );
}
