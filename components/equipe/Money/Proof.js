"use client";
/** O comprovante que a empresa mandou. Na demonstração, um desenho de exemplo com os dados do pedido. */
import { useState } from "react";
import Sheet from "@/components/molecules/Sheet/Sheet";
import DocumentViewer from "@/components/organisms/DocumentViewer/DocumentViewer";
import { when } from "@/lib/equipe/say";
import samples from "@/lib/samples";
import { brl } from "@/lib/themes";

export default function Proof({ r, e, loja, onClose }) {
  const details = [["Valor pedido", brl(r.valor)], ["Loja", loja], ["Avisou em", when(r.informadaEm)], ["Quem avisou", r.por]];
  const [pages] = useState(() => samples({ id: "comprovante", details }, e.nome));
  return <Sheet title="Comprovante" wide onClose={onClose}><DocumentViewer pages={pages} name={`comprovante-${r.id}`} status="Enviado pela empresa" details={details}><p>Compare com o extrato da sua conta antes de confirmar.</p></DocumentViewer></Sheet>;
}
