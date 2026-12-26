"use client";
/** Empresa: quem ela é, a nota que recebe de quem trabalhou e o cadastro. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Icon from "@/components/atoms/Icon/Icon";
import Items from "@/components/app/Settings/Items";
import { usePhoto } from "@/components/app/Settings/Photo";
import { Distribution, ReviewList, ReviewsSheet } from "@/components/organisms/Reviews/Reviews";
import { Card } from "@/components/worker/WorkerEarnings/parts";
import { askText } from "@/components/company/NoAccess/NoAccess";
import { LIVE } from "@/lib/api";
import { average, can, numbers } from "@/lib/company";
import { photoOf } from "@/lib/faces";
import { companyReviews } from "@/services/missions";
import CloseCompany from "./CloseCompany";
import { useConfig } from "@/services/config";
import { aboutFields, readOnly } from "./fields";
import styles from "./Profile.module.css";

const FEW = 3;

export default function Profile({ data, list, settings, onEdit }) {
  const { foto, sure, remove, edit, change, view } = usePhoto(true);
  const [all, setAll] = useState(false);
  const reviews = companyReviews(data).map((r) => ({ ...r, photo: photoOf({ id: r.who, name: r.name }) }));
  const n = numbers(list);
  const { nome, cnpj, sobre, unidades } = settings;
  const mine = can(settings, "conta");
  const about = aboutFields(useConfig(), settings.segmento);
  return (
    <>
      <section className={styles.hero}>
        {mine ? <button type="button" className={styles.face} aria-label={foto ? "Ajustar logo" : "Adicionar logo"} onClick={edit}>
          <Avatar name={nome} src={foto} /><span aria-hidden="true"><Icon name="edit" size={22} /></span>
        </button> : <span className={styles.face}><Avatar name={nome} src={foto} /></span>}
        <div className={styles.who}>
          <h2>{nome}</h2>
          <p>CNPJ {cnpj}</p>
          {mine && <div className={styles.links}>
            <button type="button" onClick={change}>{foto ? "Trocar logo" : "Adicionar logo"}</button>
            {foto && <button type="button" onClick={remove}>{sure ? "Confirmar remoção" : "Remover"}</button>}
          </div>}
        </div>
        <dl>
          <div><dt>Nota</dt><dd>{average(reviews)}</dd></div>
          <div><dt>Missões</dt><dd>{list.filter((m) => !m.canceled).length}</dd></div>
          <div><dt>Pessoas</dt><dd>{n.people}</dd></div>
          <div><dt>Unidades</dt><dd>{unidades.length}</dd></div>
        </dl>
      </section>

      <div className={styles.pair}>
        <Card title="Apresentação" action={mine && <button type="button" onClick={() => onEdit(about[1].items.find((i) => i.id === "sobre"))}>{sobre ? "Editar" : "Escrever"}</button>}>
          {sobre ? <p className={styles.quote}>{sobre}</p> : <p className={styles.soft}>{!mine ? "A empresa ainda não escreveu a apresentação." : <>Conte em uma frase como é trabalhar aí. É a primeira coisa que a pessoa lê sobre a empresa.</>}</p>}
          <h3>O que ajuda a sua nota</h3>
          <ul className={styles.tips}>
            <li>Explicar por onde entrar e quem procurar</li>
            <li>Receber a pessoa no horário combinado</li>
            <li>Confirmar as horas no mesmo dia</li>
          </ul>
        </Card>
        <Card title="Sua nota">
          <Distribution list={reviews} />
          <p className={styles.soft}>{reviews.length ? !LIVE && "Avaliações e fotos de exemplo." : "A nota aparece depois da primeira missão."}</p>
        </Card>
        <Card title="Avaliações" action={reviews.length > 0 && <button type="button" onClick={() => setAll(true)}>Abrir tudo ({reviews.length})</button>}>
          {!reviews.length && <p className={styles.soft}>Depois de cada missão, quem trabalhou dá as estrelas e conta como foi. Os comentários ficam aqui.</p>}
          <ReviewList list={reviews.slice(0, FEW)} />
        </Card>
      </div>
      <Items groups={mine ? about : readOnly(about, settings)} run={(_, item) => onEdit(item)} note={mine ? "" : `Você vê os dados, mas não edita. Quer mudar algo? ${askText(settings, "conta")}`} />
      {mine && <CloseCompany data={data} settings={settings} />}
      {view}
      {all && <ReviewsSheet title="Avaliações" list={reviews} onClose={() => setAll(false)} />}
    </>
  );
}
