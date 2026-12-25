"use client";
/** Todas as funções, com busca. O Início mostra só as principais. */
import { useState } from "react";
import Link from "next/link";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import { Empty } from "@/components/app/Page/Page";
import Search, { has } from "@/components/molecules/Search/Search";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { roleOpen } from "@/lib/company";
import { ROLES } from "@/lib/missions";
import { brl } from "@/lib/themes";
import styles from "./Cards.module.css";

export default function RolesSheet({ onClose }) {
  const [query, setQuery] = useState("");
  const found = ROLES.filter((r) => roleOpen(r.id) && has(r.name, query));
  return (
    <Sheet title="Escolha a função" onClose={onClose}>
      <div className={styles.all}>
        <Search label="Buscar função" value={query} onChange={setQuery} />
        {found.length ? <ul>{found.map((r) => <li key={r.id}><Link href={`/empresa/nova?funcao=${r.id}`}><RoleArt role={r.id} /><span><strong>{r.name}</strong>{brl(r.rate)} por hora</span></Link></li>)}</ul>
          : <Empty action={<button type="button" onClick={() => setQuery("")}>Limpar busca</button>}>Nenhuma função com “{query.trim()}”.</Empty>}
      </div>
    </Sheet>
  );
}
