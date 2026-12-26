"use client";
/**
 * Perfil de quem reservou, do jeito que a empresa pode ver: trabalho e avaliações.
 * Telefone, CPF, endereço e Pix nunca aparecem aqui.
 */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { ReviewList, ReviewsSheet } from "@/components/organisms/Reviews/Reviews";
import { trainingsNow } from "@/components/worker/WorkerTraining/WorkerTraining";
import useTask from "@/components/company/CompanyTeam/useTask";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { average, can } from "@/lib/company";
import { photoOf } from "@/lib/faces";
import { role } from "@/lib/missions";
import { grade, presence } from "@/lib/worker";
import { ME, personCard, toggleBlock, toggleFavorite } from "@/services/missions";
import styles from "./PersonSheet.module.css";

const FEW = 3;
/** Nome de um curso, seja de uma função ou geral. */
export const courseName = (id) => trainingsNow().find((t) => t.id === id)?.name || role(id)?.name || id;

function presenceOf(card, data) {
  if (card.id !== ME) return card.presence;
  const mine = presence(data);
  return mine.isNew ? null : Math.round(mine.rate * 100);
}

export default function PersonSheet({ id, name, onClose }) {
  const data = useDemo();
  const [settings] = useSettings();
  const [asking, setAsking] = useState(false);
  const [all, setAll] = useState(false);
  const card = personCard(id, name);
  const favorite = (data.company.favorites || []).includes(id);
  const blocked = (data.company.blocked || []).includes(id);
  const seen = presenceOf(card, data);
  // Quem assina a avaliação é a loja, não uma pessoa.
  const reviews = card.reviews.map((r) => ({ ...r, name: r.place }));
  const total = card.reviewsTotal ?? reviews.length; // a lista pode vir só com as mais recentes
  const gone = card.gone || data.missions.some((m) => m.people.some((p) => p.id === id && p.gone));
  const heart = useTask();
  const ban = useTask();
  const like = () => heart.go("favorito", favorite ? "Saiu dos favoritos." : "Entrou nos favoritos.", "toggleFavorite", toggleFavorite, id);
  const block = async () => { if (await ban.go("bloqueio", blocked ? "Pessoa desbloqueada." : "Pessoa bloqueada.", "toggleBlock", toggleBlock, id)) setAsking(false); };

  // A folha pode abrir por cima de outra: o Esc desta não pode fechar a de baixo.
  return (
    <div className={styles.layer} onCancel={(e) => e.stopPropagation()}>
      <Sheet title="Perfil" onClose={onClose}>
        <div className={styles.root}>
          <div className={styles.who}>
            <Avatar name={card.name} src={gone ? "" : photoOf(card)} className={styles.face} />
            <h3>{card.name}</h3>
            {can(settings, "publicar") && !blocked && !gone && (
              <button type="button" className={styles.like} aria-pressed={favorite} aria-label={favorite ? "Tirar dos favoritos" : "Favoritar"} onClick={like}><Icon key={String(favorite)} name="heart" size={26} /></button>
            )}
          </div>
          {heart.trouble}
          {gone && <p className={styles.remind}>Esta pessoa excluiu a conta. O que ela trabalhou aqui continua guardado, sem o nome e a foto.</p>}
          {blocked && !gone && <p className={styles.remind}>Pessoa bloqueada. Ela não vê as missões novas da empresa.</p>}
          <dl className={styles.numbers}>
            <div><dt>Nota das lojas</dt><dd>{total > reviews.length ? grade(card) : average(card.reviews)}</dd></div>
            <div><dt>Missões feitas</dt><dd>{card.done}</dd></div>
            <div><dt>Presença</dt><dd>{seen == null ? "–" : `${seen}%`}</dd></div>
            <div><dt>Na sua empresa</dt><dd>{card.here}</dd></div>
          </dl>
          <section>
            <h3 className={styles.title}>Cursos</h3>
            {card.trainings.length ? <ul className={styles.courses}>{card.trainings.map((t) => <li key={t}><Icon name="check" size={18} />{courseName(t)}</li>)}</ul> : <p className={styles.soft}>Nenhum curso concluído ainda.</p>}
          </section>
          <section>
            <h3 className={styles.title}>Avaliações das lojas</h3>
            {reviews.length ? <ReviewList list={reviews.slice(0, FEW)} /> : <p className={styles.soft}>Ninguém avaliou ainda. Pode ser a primeira missão.</p>}
            {reviews.length > FEW && <Button full variant="quiet" onClick={() => setAll(true)}>Ver todas ({total})</Button>}
          </section>
          {ban.trouble}
          {gone ? null : !can(settings, "pessoas") ? <p className={styles.soft}>Só o responsável pela conta pode bloquear uma pessoa.</p> : asking ? (
            <div className={styles.ask} role="group" aria-label="Bloquear pessoa">
              <p>Bloquear {card.name}? As missões novas da empresa deixam de aparecer para essa pessoa. O que já foi reservado continua valendo, e dá para desfazer aqui.</p>
              <Button full variant="secondary" status={ban.on("bloqueio")} onClick={block}>Sim, bloquear</Button>
              <Button full variant="quiet" onClick={() => setAsking(false)}>Voltar</Button>
            </div>
          ) : <button type="button" className={styles.block} onClick={() => (blocked ? block() : setAsking(true))}><Icon name="block" />{blocked ? "Desbloquear pessoa" : "Bloquear pessoa"}</button>}
          {!LIVE && id !== ME && <p className={styles.soft}>Demonstração: pessoa e avaliações de exemplo.</p>}
        </div>
      </Sheet>
      {all && <div className={styles.layer} onCancel={(e) => e.stopPropagation()}><ReviewsSheet title="Avaliações" list={reviews} onClose={() => setAll(false)} /></div>}
    </div>
  );
}
