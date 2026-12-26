"use client";
/** Quem abriu a conta é sócio ou procurador? Contas antigas não disseram, e só a equipe sabe. */
import { useState } from "react";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { Decide, Facts, Person, Choice } from "@/components/admin/Kit";
import { LINK, LINKS, PAPER, linkName } from "@/lib/admin/reasons";
import { act } from "@/services/act";
import { linkStops, setLink } from "@/services/admin/cadastros";
import styles from "./People.module.css";

const MEANS = { socio: "Está no contrato social. Publica sem precisar de procuração.", procurador: "Cuida da empresa com procuração. Só publica com ela aprovada.", convidado: "Trabalha na empresa e foi convidado por quem responde por ela." };
/** Os passos. onSave(vinculo, motivo): quem grava é a página. */
export function LinkForm({ g, onSave, onBack, onDone }) {
  const [link, setLinkTo] = useState(g.vinculo || (g.procurador ? "procurador" : "")), stops = link && linkStops(g, link), same = !!link && g.vinculo === link;
  return (
    <Decide reasons={LINK} ask="Como você soube?" action="Salvar ligação" done="Ligação salva." ready={!!link && !same} onBack={onBack} onDone={onDone} onRun={({ text }) => act("setLink", onSave, link, text)}
      after={!link ? ["Escolha a ligação acima."] : same ? ["Esta já é a ligação de hoje. Escolha outra para mudar."] : [stops ? "A pessoa para de publicar agora e recebe um aviso pedindo a procuração." : "A pessoa continua publicando como hoje, sem aviso nenhum.", stops && "As missões já publicadas continuam.", "Dá para corrigir depois, na ficha da empresa."]}>
      <div className={styles.group}><h3>O que esta pessoa é da empresa?</h3><Choice label="Ligação com a empresa" options={LINKS} value={link} onChange={setLinkTo} />{link && <p className={styles.note}>{MEANS[link]}</p>}</div>
    </Decide>
  );
}
export default function LinkSheet({ item: g, onClose }) {
  return (
    <Sheet title="Ligação com a empresa" onClose={onClose}>{(close) => (
      <>
        <Person name={g.nome} text={`${g.papel} em ${g.empresa.nome}`} />
        <Facts rows={[["E-mail", g.email], ["No cadastro, disse que", g.procurador ? "Tem procuração" : "Não informou"], ["Procuração", PAPER[g.procuracao]], g.feito && ["Ligação", linkName(g.vinculo)]].filter(Boolean)} />
        {!g.feito && <LinkForm g={g} onSave={(link, text) => setLink(g.id, link, text)} onBack={close} onDone={close} />}
      </>
    )}</Sheet>
  );
}
