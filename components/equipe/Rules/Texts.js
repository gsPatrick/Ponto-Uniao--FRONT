"use client";
/**
 * Dúvidas e termos: a equipe escreve, e os números vêm das regras de hoje.
 * Dúvida salva vale na hora. Termo fica como rascunho até publicar, porque todo mundo precisa aceitar de novo.
 */
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Button from "@/components/atoms/Button/Button";
import Blank from "@/components/app/Blank/Blank";
import { has } from "@/components/molecules/Search/Search";
import { Dock, Filters, Note } from "@/components/equipe/Kit/Kit";
import { fillText, gapsIn, partsOf, TEXTS } from "@/lib/equipe/texts";
import useTeam from "@/lib/equipe/useTeam";
import { count } from "@/lib/missions";
import Publish from "./Publish";
import TextSheet from "./TextSheet";
import styles from "./Texts.module.css";

const PICK = TEXTS.map((t) => [t.id, t.name]);
const plain = (body) => body.flat().join(" ");
export default function Texts({ now }) {
  const { textos } = useTeam();
  const asked = useSearchParams().get("texto");
  const [at, setAt] = useState(TEXTS.some((t) => t.id === asked) ? asked : "trabalhar");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);
  const [publish, setPublish] = useState(false);
  const kind = TEXTS.find((t) => t.id === at);
  const list = useMemo(() => (kind.law ? partsOf(textos[at]).map((s, i) => ({ i, title: s.title, body: s.body, cru: s, draft: textos.rascunho.includes(`${at}:${s.id}`) })) : textos[at].map((x, i) => ({ i, title: x.q, body: [x.a], cru: x }))), [kind, at, textos]);
  const shown = list.map((x) => ({ ...x, title: fillText(x.title, now, kind.company), text: plain(fillText(x.body, now, kind.company)), gaps: gapsIn([x.title, ...x.body]).length })).filter((x) => has(`${x.title} ${x.text}`, query));
  const n = textos.rascunho.length;
  return (
    <>
      <Filters search="Buscar no texto" query={query} onQuery={setQuery} picks={[{ label: "Texto", options: PICK, value: at, onChange: setAt }]} />
      <div className={styles.top}>
        <Note>{kind.law ? `Versão ${textos.versao}, de ${textos.data}. As mudanças só valem depois de publicar, e todos aceitam de novo.` : "O que você salvar vale na hora, no site e no aplicativo."}</Note>
        {!kind.law && <Button variant="secondary" onClick={() => setOpen({ i: list.length, novo: true, cru: { q: "", a: "" } })}>Nova pergunta</Button>}
      </div>
      {shown.length ? (
        <ul className={styles.grid}>
          {shown.map((x) => (
            <li key={`${at}-${x.i}`}>
              <button type="button" onClick={() => setOpen(x)}>
                <strong>{x.title}</strong>
                <span className={styles.peek}>{x.text}</span>
                {(x.draft || x.gaps > 0) && <small>{[x.draft && "Rascunho", x.gaps > 0 && count(x.gaps, "parte para preencher", "partes para preencher")].filter(Boolean).join(". ")}</small>}
              </button>
            </li>
          ))}
        </ul>
      ) : <Blank soft title="Nada com essa busca" text="Confira a escrita ou escolha outro texto." />}
      {n > 0 && <Dock title={count(n, "parte em rascunho", "partes em rascunho")} text="Ninguém vê ainda."><Button onClick={() => setPublish(true)}>Publicar</Button></Dock>}
      {open && <TextSheet kind={kind} item={open} now={now} many={list.length} onClose={() => setOpen(null)} />}
      {publish && <Publish textos={textos} now={now} onClose={() => setPublish(false)} />}
    </>
  );
}
