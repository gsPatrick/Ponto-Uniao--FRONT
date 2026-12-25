import Avatar from "@/components/atoms/Avatar/Avatar";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { average } from "@/lib/company";
import { companyReviews } from "@/services/missions";
import styles from "./Panels.module.css";

/** O que aparece para quem vê uma missão da empresa. */
export default function PreviewSheet({ data, settings, onClose }) {
  const reviews = companyReviews(data);
  return (
    <Sheet title="Como veem a empresa" onClose={onClose}>
      <div className={styles.preview}>
        <Avatar name={settings.nome} src={settings.foto} />
        <h3>{settings.nome}</h3>
        <p>{reviews.length ? `Nota ${average(reviews)}, de quem já trabalhou aí` : "Ainda sem avaliações"}</p>
      </div>
      {settings.sobre && <p>{settings.sobre}</p>}
      <Paged items={settings.unidades} size={5} label="Páginas de unidades">{(part) => <ul className={styles.places}>
        {part.map((u) => <li key={u.id}><strong>{u.nome}</strong>{u.endereco}<span>{u.chegada || "Sem instrução de chegada."}</span></li>)}
      </ul>}</Paged>
      <p className={styles.note}>CNPJ, telefone, e-mail, gastos e gestores não aparecem para quem trabalha.</p>
    </Sheet>
  );
}
