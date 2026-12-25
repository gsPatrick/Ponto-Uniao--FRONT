/** Conquistas que abrem missões especiais: o que falta e o que cada uma libera. */
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { count } from "@/lib/missions";
import sealList from "./sealData";
import styles from "./Seals.module.css";

export default function Seals({ data }) {
  return (
    <div className={styles.root}>
      <ul className={styles.list}>
        {sealList(data).map((s) => (
          <li key={s.id} className={s.ok ? styles.ok : ""}>
            <div className={styles.top}><BrandMark key={String(s.ok)} state={s.ok ? "join" : "empty"} /><div><h3>{s.name}</h3><p>{s.text}</p></div></div>
            <ul className={styles.steps}>{s.steps.map((x) => <li key={x.text} className={x.ok ? styles.done : ""}><i aria-hidden="true">{x.ok && <Icon name="check" size={16} />}</i><span>{x.text}<span className="sr-only">{x.ok ? ", pronto" : ", falta"}</span></span></li>)}</ul>
            <div className={styles.opens}>
              <h4>{s.ok ? "Abriu para você" : "Abre para você"}</h4>
              {s.roles.map((r) => (
                <p key={r.id}><RoleArt role={r.id} /><span><strong>{r.name}</strong>{r.jobs ? count(r.jobs, "missão aberta", "missões abertas") : "Sem missões agora"}</span>
                  {r.jobs > 0 && <Link href={`/autonomo/missoes?busca=${encodeURIComponent(r.name)}`}>Ver<span className="sr-only"> missões, {r.name}</span></Link>}</p>
              ))}
              {s.asked > 0 && <p><span>{count(s.asked, "outra missão pede", "outras missões pedem")} esta conquista.</span></p>}
            </div>
          </li>
        ))}
      </ul>
      <p className={styles.note}>Critérios de exemplo. A regra oficial ainda será definida.</p>
    </div>
  );
}
export const SealsSheet = ({ data, onClose }) => <Sheet title="Missões especiais" onClose={onClose}><Seals data={data} /></Sheet>;
