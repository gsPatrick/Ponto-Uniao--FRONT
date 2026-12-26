"use client";
/** Pessoas: favoritos, bloqueados e quem já trabalhou aqui. Tocar em alguém abre o perfil. */
import { useState } from "react";
import Link from "next/link";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Blank from "@/components/app/Blank/Blank";
import { Empty } from "@/components/app/Page/Page";
import { askText } from "@/components/company/NoAccess/NoAccess";
import PersonSheet from "@/components/company/PersonSheet/PersonSheet";
import Paged from "@/components/molecules/Paged/Paged";
import Search, { has } from "@/components/molecules/Search/Search";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { LIVE } from "@/lib/api";
import { can, plural } from "@/lib/company";
import { photoOf } from "@/lib/faces";
import { dayShort } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { toggleBlock, toggleFavorite } from "@/services/missions";
import styles from "./Panels.module.css";

const PAGE = 12;
const MANY = 6; // a partir daqui aparece a busca
const CAME = ["finalizada", "analise"];

/** Todo mundo que aparece nas missões da empresa: nome, quantas vezes veio e a última. */
function everyone(list) {
  const found = new Map();
  for (const m of list) for (const p of m.people) {
    const old = found.get(p.id) || { id: p.id, name: p.name, times: 0, last: "" };
    const came = CAME.includes(p.status);
    found.set(p.id, { ...old, times: old.times + came, last: came && m.date > old.last ? m.date : old.last });
  }
  return found;
}
const KINDS = {
  favoritos: { name: "Favoritos", lead: "Quem você quer ver de volta. O coração é só da empresa: a pessoa não fica sabendo.", title: "Quem você quer ver de volta?", text: "Abra o perfil de quem trabalhou bem e toque no coração. A pessoa aparece aqui." },
  vieram: { name: "Já vieram", lead: "Quem já trabalhou em uma missão da empresa.", title: "Ninguém trabalhou aqui ainda.", text: "Depois da primeira missão, você encontra aqui quem veio e pode abrir o perfil." },
  bloqueados: { name: "Bloqueados", lead: "Não veem mais as missões novas da empresa. O que já estava reservado continua valendo.", title: "Ninguém bloqueado.", text: "Se for preciso, bloqueie pelo perfil da pessoa. Dá para desfazer aqui." },
};

export default function People({ data, list, settings }) {
  const { favorites = [], blocked = [] } = data.company;
  const [kind, setKind] = useState("favoritos");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);
  const all = everyone(list);
  const person = (id) => all.get(id) || { id, name: "Pessoa de uma missão antiga", times: 0, last: "" };
  const rows = {
    favoritos: favorites.map(person), bloqueados: blocked.map(person),
    vieram: [...all.values()].filter((p) => p.times && !blocked.includes(p.id)).sort((a, b) => b.last.localeCompare(a.last)),
  };
  const now = KINDS[kind];
  const found = rows[kind].filter((p) => has(p.name, query));
  // Favoritar é do dia a dia de quem publica; bloquear, só de quem cuida das pessoas. O perfil segue a mesma regra.
  const [likes, blocks] = [can(settings, "publicar"), can(settings, "pessoas")];
  const change = (k) => { setKind(k); setQuery(""); };
  const like = (p) => { notify(favorites.includes(p.id) ? "Saiu dos favoritos." : "Entrou nos favoritos."); toggleFavorite(p.id); };
  const free = (p) => { toggleBlock(p.id); notify("Pessoa desbloqueada."); };
  const act = (p) => {
    if (kind === "bloqueados") return blocks && ["block", "Desbloquear", free];
    return likes && ["heart", favorites.includes(p.id) ? "Tirar dos favoritos" : "Favoritar", like];
  };
  return (
    <>
      <div className={styles.pickers}><Segmented label="Quais pessoas" options={Object.entries(KINDS).map(([id, k]) => ({ id, name: k.name }))} value={kind} onChange={change} /></div>
      {rows[kind].length > 0 && <p className={styles.lead}>{now.lead}</p>}
      {rows[kind].length > MANY && <Search label="Buscar pessoa" value={query} onChange={setQuery} />}
      {!rows[kind].length && (
        <Blank title={now.title} text={now.text}>
          {kind !== "vieram" && rows.vieram.length > 0 ? <Button onClick={() => change("vieram")}>Ver quem já veio</Button> : <Button as={Link} href="/empresa/missoes">Ver missões</Button>}
        </Blank>
      )}
      {found.length > 0 && (
        <Paged items={found} size={PAGE} label="Páginas de pessoas" reset={`${kind}${query}`}>{(part) => <ul className={styles.cards}>
          {part.map((p) => {
            const button = act(p);
            return (
              <li key={p.id} className={styles.human}>
                <button type="button" className={styles.person} onClick={() => setOpen(p)}>
                  <Avatar name={p.name} src={p.foto || photoOf(p)} className={styles.face} />
                  <span className={styles.text}><strong>{p.name}</strong>{p.times ? `Veio ${plural(p.times, "vez", "vezes")}` : "Ainda não trabalhou aqui"}{p.last && <span>Última: {dayShort(p.last).toLowerCase()}</span>}</span>
                </button>
                {button && <button type="button" className={styles.off} onClick={() => button[2](p)}><Icon name={button[0]} />{button[1]}<span className="sr-only">, {p.name}</span></button>}
              </li>
            );
          })}
        </ul>}</Paged>
      )}
      {rows[kind].length > 0 && !found.length && <Empty action={<button type="button" className={styles.link} onClick={() => setQuery("")}>Limpar busca</button>}>Ninguém com “{query.trim()}”.</Empty>}
      {kind === "bloqueados" && !blocks && rows.bloqueados.length > 0 && <p className={styles.note}>Você vê a lista, mas não muda. {askText(settings, "pessoas")}</p>}
      {!LIVE && <p className={styles.note}>Demonstração: pessoas e fotos de exemplo.</p>}
      {open && <PersonSheet id={open.id} name={open.name} onClose={() => setOpen(null)} />}
    </>
  );
}
