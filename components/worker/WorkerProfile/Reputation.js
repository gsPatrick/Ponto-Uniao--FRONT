"use client";
/**
 * Reputação: a pontuação enche o U e o ponto pousa quando ele termina.
 * Ao lado, o que forma a pontuação; embaixo, avaliações e presença.
 */
import Openings from "@/components/worker/Openings/Openings";
import Blank from "@/components/app/Blank/Blank";
import { Distribution, ReviewList } from "@/components/organisms/Reviews/Reviews";
import { Card } from "@/components/worker/WorkerEarnings/parts";
import { dayShort, role, shortDate } from "@/lib/missions";
import Problem from "@/components/app/Problem/Problem";
import Paged from "@/components/molecules/Paged/Paged";
import useAction from "@/hooks/useAction";
import { notify } from "@/lib/notify";
import { ABSENCE_WINDOW, CANCEL_UNTIL, FIRST_SCORE, PAUSE_DAYS } from "@/lib/rules";
import { presence, score } from "@/lib/worker";
import { reviews } from "@/services/missions";
import { act } from "@/services/act";
import { withdrawReview } from "@/services/profile";
import { companyStore } from "@/services/settings";
import { plural } from "@/lib/company";
import styles from "./Reputation.module.css";

const FEW = 5;
const FIRST = 5;
const FEW_REVIEWS = 4;
const ANSWERS = 3;
const TIPS = ["Chegue dez minutos antes e procure o responsável.", "Pergunte o que é mais importante naquele turno.", "Avise a loja antes de sair e faça o check-out."];

/** Avaliações com a imagem da loja; o mercado de exemplo usa a logo da área da empresa. */
export const storeReviews = (data) => reviews(data).map((r) => ({ ...r, name: r.place, photo: r.foto ?? (r.place === data.company?.name ? companyStore.get().foto : "") }));
const DONE = { aceita: "A nota foi retirada", negada: "A nota foi mantida" };
function Withdraw({ id }) {
  const { run, problem } = useAction();
  const drop = async () => { if (await run(() => act("withdrawReview", withdrawReview, id))) notify("Pedido retirado."); };
  return <><button type="button" className={styles.contest} onClick={drop}>Em análise. Retirar</button><Problem problem={problem} onRetry={drop} /></>;
}
/** Botão de contestar de cada avaliação; também vale na folha com todas. */
export const contest = (settings, onSheet) => function Contest(r) {
  const mine = settings.notasContestadas.find((c) => c.id === r.id);
  if (DONE[mine?.situacao]) return <p className={styles.soft}>Você contestou. {DONE[mine.situacao]}.</p>;
  return mine ? <Withdraw id={r.id} />
    : <button type="button" className={styles.contest} aria-label={`Contestar a avaliação de ${shortDate(r.date)}`} onClick={() => onSheet({ id: "contestar", review: r })}>Contestar</button>;
};

export default function Reputation({ data, settings, onSheet }) {
  const { value, parts, isNew } = score(data);
  const { absences, cancels, missed, dropped, rate } = presence(data);
  const asked = settings.notasContestadas.filter((c) => DONE[c.situacao]); // a resposta fica aqui: a nota retirada sai da lista
  const list = storeReviews(data);
  const events = [...absences.map((m) => ({ ...m, kind: "Falta" })), ...cancels.map((c) => ({ ...c, kind: "Cancelada com antecedência" }))];

  return (
    <div className={styles.screen}>
      <section className={styles.hero}>
        <div className={styles.gauge}>
          <svg viewBox="6 4 52 56" aria-hidden="true">
            <path d="M14 24v10a18 18 0 0 0 36 0V24" />
            <path className={styles.fill} pathLength="100" strokeDasharray={`${value} 200`} d="M14 24v10a18 18 0 0 0 36 0V24" />
            <circle cx="32" cy="18" r="9" />
          </svg>
          <p><strong>{value}</strong>{isNew ? "pontos para começar" : "de 100 pontos"}</p>
        </div>
        <div className={styles.parts}>
          <h2>O que forma a sua pontuação</h2>
          <ul>
            {parts.map((p, i) => <li key={p.id} style={{ "--v": isNew ? 0 : p.got / p.max, "--n": i }}><span><strong>{p.name}</strong>{p.text}</span><b>{isNew ? `até ${p.max}` : `${p.got} de ${p.max}`}</b><i aria-hidden="true" /></li>)}
          </ul>
          <p>{isNew ? `Toda conta nova começa com ${FIRST_SCORE} pontos. Eles valem até a primeira avaliação de uma loja; depois, a conta soma as três partes acima.` : `Toda conta nova começa com ${FIRST_SCORE} pontos. Depois da primeira avaliação, valem as três partes acima.`} Conta de exemplo: a regra oficial ainda será definida.</p>
        </div>
      </section>

      <div className={styles.cols}>
        <Card title="Avaliações das lojas" action={list.length > 0 && <button type="button" onClick={() => onSheet({ id: "avaliacoes" })}>Abrir tudo ({list.length})</button>}>
          {list.length > 0 ? <ReviewList list={list.slice(0, FIRST)} extra={contest(settings, onSheet)} /> : <Blank soft title="Sua primeira nota vem aí" text="Depois de cada missão, a loja dá as estrelas e conta como foi." />}
          {list.length < FEW_REVIEWS && (
            <div className={styles.start}>
              <h3>Para começar bem</h3>
              <ul className={styles.rules}>{TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          )}
          {list.length < FEW_REVIEWS && <div className={styles.jobs}><Openings title={list.length ? "Para a próxima nota" : "Comece por estas missões"} /></div>}
        </Card>

        <div className={styles.side}>
          {list.length > 0 && <Card title="Suas notas"><Distribution list={list} /></Card>}
          {asked.length > 0 && <Card title="Respostas da equipe">
            <Paged items={asked} size={ANSWERS} label="Páginas de respostas">{(part) => <ul className={styles.events}>
              {part.map((c) => <li key={c.id}><strong>{DONE[c.situacao]}</strong>{c.role && `${role(c.role).name}, ${c.place}, ${dayShort(c.date)}. ${c.stars} de 5 estrelas.`}{c.resposta && <p>{c.resposta}</p>}</li>)}
            </ul>}</Paged>
          </Card>}
          <Card title="Presença">
            <dl className={styles.nums}>
              <div><dt>Comparecimento</dt><dd>{isNew ? "–" : `${Math.round(rate * 100)}%`}</dd></div>
              <div><dt>Faltas</dt><dd>{missed}</dd></div>
              <div><dt>Canceladas</dt><dd>{dropped}</dd></div>
            </dl>
            {events.length > 0 ? <ul className={styles.events}>{events.slice(0, FEW).map((e, i) => <li key={i}><strong>{e.kind}</strong>{role(e.role).name}, {dayShort(e.date)}</li>)}</ul> : !missed && !dropped && <p>Nenhuma falta nem cancelamento. Suas reservas estão liberadas.</p>}
          </Card>
          <Card title="Como funciona">
            <ul className={styles.rules}>
              <li>Cancelar até {CANCEL_UNTIL} horas antes não tira pontos.</li>
              <li>Faltar baixa a presença e pausa novas reservas: {plural(PAUSE_DAYS[0], "dia", "dias")} na primeira falta, e mais se acontecer de novo em {plural(ABSENCE_WINDOW, "dia", "dias")}.</li>
              <li>Recusar ou ignorar uma missão não muda nada: a escolha é sua.</li>
            </ul>
            <p className={styles.soft}>Regras de exemplo, ainda em revisão.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
