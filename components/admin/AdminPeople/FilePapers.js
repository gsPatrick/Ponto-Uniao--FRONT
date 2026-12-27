"use client";
/** Os documentos de uma conta: o que está em análise, o que já foi conferido, as verificações e o que a equipe pediu. */
import { dot } from "@/lib/admin/queues";
import { useRouter } from "next/navigation";
import { Names, Part, Soft } from "@/components/admin/Kit";
import { dayShort } from "@/lib/missions";
import { askedFor, dayOf, papersFor } from "@/services/admin/cadastros";

const RESULT = (d) => (!d.feito ? "Esperando você conferir" : d.feito === "aprovado" ? "Aprovado" : d.suspeita ? "Em verificação" : "Pedimos outro"), ALERT = { aberto: "Esperando você decidir", confirmado: "Suspeita confirmada", limpo: "Liberada" };
export function Papers({ f }) {
  const router = useRouter(), papers = papersFor(f.id), asked = askedFor(f.id);
  return (
    <>
      <Part title="Enviados">{papers.length ? <Names items={papers.map((d) => ({ id: d.id, name: d.name, text: `${RESULT(d)}. ${dayOf(d.decididoEm || d.desde)}`, onOpen: () => router.push(`/admin/documentos?abrir=${d.id}`) }))} /> : <Soft>Nada enviado depois do cadastro.</Soft>}</Part>
      {asked.length > 0 && <Part title="Você pediu"><Names items={asked.map((p) => ({ id: p.documento, name: p.documento, text: `${dot(p.motivo)}${p.ate ? ` Até ${dayShort(p.ate).toLowerCase()}` : ""}` }))} /></Part>}
      {f.alertas.length > 0 && <Part title="Verificações"><Names items={f.alertas.map((a) => ({ id: a.id, name: a.docNome, text: `${dot(a.nota)} ${ALERT[a.situacao]}`, onOpen: () => router.push(`/admin/verificacao?abrir=${a.id}`) }))} /></Part>}
    </>
  );
}
