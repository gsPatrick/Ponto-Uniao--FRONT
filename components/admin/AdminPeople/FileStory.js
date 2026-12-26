"use client";
/** O que a equipe já fez nesta conta, com o mesmo texto do Registro. */
import Paged from "@/components/molecules/Paged/Paged";
import { Part, Soft, Timeline } from "@/components/admin/Kit";
import useSettings from "@/hooks/useSettings";
import { sentence, whenText } from "@/lib/admin/registry";
import { ME } from "@/services/admin/store";

export function Story({ f }) {
  const [settings] = useSettings(), me = { id: ME.id, nome: settings.nome };
  return <Part title="O que a equipe fez">{f.log.length ? <Paged items={f.log} size={8} label="Páginas do histórico">{(part) => <Timeline items={part.map((r) => ({ id: r.id, title: sentence(r, me), text: r.detalhe?.motivo, when: whenText(r.em) }))} />}</Paged> : <Soft>Ninguém da equipe mexeu nesta conta ainda.</Soft>}</Part>;
}
