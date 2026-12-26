"use client";
/** Demonstração: troca quem está usando a conta, para ver o que cada papel alcança. */
import { useId } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Select from "@/components/atoms/Select/Select";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { ACCESS, actor } from "@/lib/company";
import { notify } from "@/lib/notify";
import styles from "./Panels.module.css";

export default function UsingAs() {
  const id = useId();
  const [settings, save] = useSettings();
  const now = actor(settings);
  const place = settings.unidades.find((u) => u.id === now.unidade)?.nome || "todas as unidades";
  // Quem ainda não aceitou o convite não tem como usar a conta.
  const list = settings.gestores.filter((g) => !g.convite);
  const change = (quem) => { save("quem", quem); notify(`Agora você usa a conta como ${ACCESS[list.find((g) => g.id === quem).papel][0]}.`); };
  return (
    <section className={styles.using} aria-labelledby={id}>
      <Avatar key={now.id} name={now.nome} className={styles.face} />
      <div>
        <h2 id={id}>Usando como {now.nome}</h2>
        <p>{ACCESS[now.papel][0]}, {place}. {ACCESS[now.papel][1]}</p>
      </div>
      {!LIVE && <div className={styles.swap}>
        <Select label="Usando como" options={list.map((g) => [g.id, `${g.nome}, ${ACCESS[g.papel][0]}`])} value={now.id} onChange={change} />
        <p>Demonstração: troque para testar cada papel.</p>
      </div>}
    </section>
  );
}
