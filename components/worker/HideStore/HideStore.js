"use client";
/** Deixar de ver as missões de uma loja. Só com confirmação; dá para desfazer nos filtros de Missões. */
import Problem from "@/components/app/Problem/Problem";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAction from "@/hooks/useAction";
import useSettings from "@/hooks/useSettings";
import { notify } from "@/lib/notify";
import { explain } from "@/lib/problems";
import { act } from "@/services/act";
import { getSettings, saveSettings } from "@/services/settings";
import styles from "./HideStore.module.css";

/** store: { place, companyId } da missão. A loja sai das duas listas, a de nomes e a de { id, nome }. */
export async function showStore({ place, companyId }) {
  const s = getSettings();
  const next = { lojasBloqueadas: s.lojasBloqueadas.filter((p) => p !== place), lojasEscondidas: s.lojasEscondidas.filter((l) => (companyId ? l.id !== companyId : l.nome !== place)) };
  try { await act("hideStore", saveSettings, next); notify(`Você volta a ver ${place}.`); } catch (e) { notify(explain(e).text); }
}

/** waits: ids das missões desta loja em que a pessoa pediu aviso; deixam de valer. */
export default function HideSheet({ mission: { place, companyId }, waits = [], booked, onHide, onClose }) {
  const { run, status, problem } = useAction();
  const hide = async (close) => {
    const s = getSettings();
    const next = {
      lojasBloqueadas: [...new Set([...s.lojasBloqueadas, place])], aviseMe: s.aviseMe.filter((id) => !waits.includes(id)),
      ...(companyId && { lojasEscondidas: [...s.lojasEscondidas.filter((l) => l.id !== companyId), { id: companyId, nome: place }] }),
    };
    if (!(await run(() => act("hideStore", saveSettings, next)))) return;
    notify("Loja escondida. Desfaça nos filtros de Missões.");
    close();
    onHide?.();
  };
  return (
    <Sheet title="Não ver mais esta loja?" onClose={onClose}>
      {(close) => (
        <>
          <p>As missões de <strong>{place}</strong>, em todas as unidades, somem das suas listas. A loja não recebe aviso.</p>
          {booked && <p>Suas reservas nela continuam valendo. Se não quiser ir, cancele cada uma no prazo.</p>}
          <p className={styles.soft}>Para voltar atrás, abra Filtros em Missões.</p>
          <Problem problem={problem} onRetry={() => hide(close)} />
          <Button full status={status} onClick={() => hide(close)}>Não ver mais</Button>
          <Button full variant="quiet" onClick={close}>Continuar vendo</Button>
        </>
      )}
    </Sheet>
  );
}

/** Lista para desfazer, dentro dos filtros. Duas lojas podem ter o mesmo nome: com identidade, cada uma tem a sua linha. */
export function HiddenStores() {
  const [{ lojasBloqueadas, lojasEscondidas }] = useSettings();
  const list = lojasEscondidas.length ? lojasEscondidas.map((l) => ({ place: l.nome, companyId: l.id })) : lojasBloqueadas.map((place) => ({ place }));
  if (!list.length) return null;
  return (
    <section className={styles.list}>
      <h3>Lojas que você não quer ver</h3>
      <ul>{list.map((l) => <li key={l.companyId || l.place}><Icon name="block" /><span>{l.place}</span><button type="button" onClick={() => showStore(l)}>Voltar a ver<span className="sr-only">, {l.place}</span></button></li>)}</ul>
    </section>
  );
}
