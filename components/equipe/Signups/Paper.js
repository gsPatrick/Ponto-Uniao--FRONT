"use client";
/** Um documento enviado. Na demonstração, um desenho de exemplo. */
import { useState } from "react";
import Sheet from "@/components/molecules/Sheet/Sheet";
import DocumentViewer from "@/components/organisms/DocumentViewer/DocumentViewer";
import samples from "@/lib/samples";

export default function Paper({ doc, nome, dados, onClose }) {
  const [pages] = useState(() => samples({ id: doc.id, details: dados }, nome));
  return <Sheet title={doc.name} wide onClose={onClose}><DocumentViewer pages={pages} name={`${doc.id}-${nome}`} status="Enviado para análise" details={[["Nome", nome], ...dados.slice(0, 4)]}><p>Confira se o nome e os números são iguais aos do cadastro.</p></DocumentViewer></Sheet>;
}
