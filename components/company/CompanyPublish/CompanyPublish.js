"use client";
/**
 * CompanyPublish: publicar uma missão em uma tela só. O resumo com o custo
 * acompanha cada escolha: ao lado no computador, embaixo no celular.
 * O que foi preenchido fica guardado nesta aba até publicar. Quem não pode
 * publicar vê a quem pedir, nunca o formulário.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/atoms/Icon/Icon";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import { PageHead } from "@/components/app/Page/Page";
import Chips from "@/components/molecules/Chips/Chips";
import MonthCalendar from "@/components/molecules/MonthCalendar/MonthCalendar";
import Blank from "@/components/app/Blank/Blank";
import Button from "@/components/atoms/Button/Button";
import { BlockedPanel, StopPanel } from "@/components/company/Blocked/Blocked";
import { publishStop } from "@/lib/blocked";
import NoAccess, { askText } from "@/components/company/NoAccess/NoAccess";
import useAction from "@/hooks/useAction";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { actor, can, limitOf, monthCost, ownMissions, plural, prepaid, roleOpen, unitsOf, walletOf } from "@/lib/company";
import { ROLES, addDays, dayShort, hourText, hoursUntil, monthKey, overlaps, parse, known, role, spanText, time, today } from "@/lib/missions";
import { opensOn } from "@/lib/booking";
import { feeOf, withFee } from "@/lib/fee";
import { notify } from "@/lib/notify";
import { baseOf, byHour, rateOf } from "@/lib/rate";
import { sealName } from "@/lib/rules";
import { act } from "@/services/act";
import { publish, rateWith } from "@/services/missions";
import { rulesFor, useRules } from "@/services/rules";
import { Needs, Offer, RoleNote } from "./Extras";
import Problem from "@/components/app/Problem/Problem";
import { MAX_TEXT, MODELS_MAX, clean, fromMission, needsOf, opensText, same, settle, shape } from "./form";
import { remindersOf } from "@/lib/perks";
import Hours from "./Hours";
import { knownPeople, reach } from "./reach";
import PickSheet from "./PickSheet";
import Published from "./Published";
import Summary, { PreviewSheet } from "./Summary";
import styles from "./CompanyPublish.module.css";

const DRAFT = "empresa.rascunho";
// Mais que isso na tela vira "ver todas", com busca.
const [UNITS, PEOPLE, MAIN] = [3, 5, 7];
const IDEAS = [["Sapato fechado", "Use sapato fechado."], ["Documento", "Traga um documento com foto."], ["Armário", "Há armário para guardar as coisas."]];

const readDraft = () => { try { return JSON.parse(sessionStorage.getItem(DRAFT)) || {}; } catch { return {}; } };
const writeDraft = (form) => { try { form ? sessionStorage.setItem(DRAFT, JSON.stringify(form)) : sessionStorage.removeItem(DRAFT); } catch {} };
/** Os primeiros da lista; se o escolhido ficou de fora, ele entra no lugar do último. */
const some = (list, n, id) => {
  if (list.length <= n + 1) return list;
  const head = list.slice(0, n);
  const chosen = list.find((x) => x.id === id);
  return !chosen || head.includes(chosen) ? head : [...head.slice(0, -1), chosen];
};
/** As funções que a empresa mais publica vêm primeiro; sem histórico, a ordem de sempre. */
const byUse = (list) => { const used = (r) => list.filter((m) => m.role === r.id).length; return ROLES.filter((r) => roleOpen(r.id)).sort((a, b) => used(b) - used(a)); };

export default function CompanyPublish() {
  const [settings] = useSettings();
  const off = publishStop(settings);
  const stop = !can(settings, "publicar")
    ? <NoAccess settings={settings} what="publicar" title="Publicar fica com outra pessoa."><Button as={Link} href="/empresa">Voltar ao Início</Button></NoAccess>
    : off?.id === "bloqueada" ? <BlockedPanel />
    : off?.id === "desativada" ? <Blank title={`${off.title}.`} text={off.text}><Button as={Link} href="/empresa/configuracoes?topico=ajuda">Falar com o suporte</Button></Blank>
    : off && <StopPanel stop={off} settings={settings} />;
  return stop ? <><PageHead title="Publicar missão" />{stop}</> : <Form />;
}

function Form() {
  const data = useDemo();
  const { missions, day } = data;
  const { version } = useRules();
  const [settings, save] = useSettings();
  const { gestores, modelos } = settings;
  // Quem cuida de uma unidade só publica nela.
  const unidades = unitsOf(settings);
  const query = useSearchParams();
  const endFor = (r) => addDays(`${monthKey(day, -rulesFor(r).MONTHS_AHEAD)}-01`, -1); // a função pode ter o prazo dela
  const [[first, told]] = useState(() => {
    const [draft, wanted, date] = [readDraft(), query.get("funcao"), query.get("dia")];
    const again = missions.find((m) => m.id === query.get("repetir") && m.company === "modelo");
    const next = again ? fromMission(again) : { ...draft };
    if (known(wanted)) next.roleId = wanted;
    next.days = clean({ days: next.days }).days;
    if (/^\d{4}-\d{2}-\d{2}$/.test(date || "") && !next.days.includes(date)) next.days = [...next.days, date];
    next.days = next.days.filter((d) => d >= day && d <= endFor(next.roleId)).sort();
    return settle(next, unidades, again ? baseOf(again) : 0);
  });
  const [form, setForm] = useState(first);
  const [warned, setNotes] = useState(told); // o que mudou no que a pessoa trouxe: { funcao, onde, horario, valor }
  const [month, setMonth] = useState(monthKey(form.days[0] || day));
  const { run, status, problem, clear } = useAction();
  const removing = useAction();
  const [tried, setTried] = useState(false);
  const [sheet, setSheet] = useState(""); // previa | funcoes | unidades | gestores | modelos
  const [sent, setSent] = useState(null); // { ids, form }
  const root = useRef(null);
  const id = useId();
  useEffect(() => { if (!sent) writeDraft(form); }, [form, sent]);

  const set = (patch) => {
    clear();
    if (patch.roleId) setNotes((n) => ({ ...n, funcao: "" }));
    if (patch.unit) setNotes((n) => ({ ...n, onde: "" }));
    if (patch.hours || patch.seats) setNotes((n) => ({ ...n, horario: "" }));
    if ("rate" in patch) setNotes((n) => ({ ...n, valor: "" }));
    setForm((f) => ({ ...f, ...patch }));
  };
  const pickRole = (id) => { if (id === roleId) return; const [next, changed] = settle({ ...form, roleId: id, rate: 0 }, unidades); set(next); setNotes(changed); };
  const setDays = (days) => set({ days: [...new Set(days)].filter((d) => d >= day && d <= end).sort() });
  const { roleId, unit, days, start, hours, seats, notes, contact, perks, bonus, rate: rate0 } = form;
  const rules = rulesFor(roleId), end = endFor(roleId), price = roleId ? rateOf(roleId, rate0, rules) : null;

  const own = ownMissions(missions, settings.unidades);
  const live = own.filter((m) => !m.canceled && unidades.some((u) => u.id === m.unitId));
  const here = live.filter((m) => m.unitId === unit);
  const place = unidades.find((u) => u.id === unit);
  const people = gestores.filter((g) => !g.unidade || g.unidade === unit);
  const who = people.find((g) => g.id === contact);
  const needs = needsOf(form);
  const rate = price ? rateWith(price.rate, bonus) : 0;
  const each = Math.round(rate * hours * 100) / 100; // o que uma pessoa recebe em um dia
  const sum = (value, n) => Math.round(value * 100) * seats * n / 100; // arredonda por pessoa, como a cobrança
  const cost = (n) => sum(withFee(each, rules.COMPANY_FEE), n);
  const total = cost(days.length);
  // A pessoa só vê e reserva poucos dias antes: quem publica com folga sabe quando a missão aparece.
  const later = days.filter((d) => opensOn({ date: d, role: roleId }) > today());
  const wallet = prepaid(settings) ? walletOf(data, unit) : null;
  const errors = {
    funcao: !roleId && "Escolha a função.",
    onde: !place && (unidades.length ? "Escolha a unidade." : "Cadastre uma unidade para publicar."),
    dias: !days.length ? "Escolha pelo menos um dia." : days.some((d) => d > end) && `Esta função só abre para publicar até ${dayShort(end).toLowerCase()}. Tire os dias depois disso.`,
    horario: days.some((d) => d < today()) ? "Um dos dias já passou. Tire ele da lista." : days.some((d) => hoursUntil({ date: d, start }) <= 0) && `Hoje às ${hourText(start)} já passou. Mude o horário ou tire o dia de hoje.`
      || (roleId && (hours < rules.HOURS_MIN || hours > rules.HOURS_MAX || seats > rules.SEATS_MAX)) && `Esta função aceita de ${spanText(rules.HOURS_MIN)} a ${spanText(rules.HOURS_MAX)} e até ${plural(rules.SEATS_MAX, "pessoa", "pessoas")}.`,
    oferta: price?.error || (roleId && !rules.BONUS.includes(bonus) && "Escolha outro adicional: este não vale mais para a função."),
    requisitos: roleId && !rules.MIN_RATING.includes(form.rating) && "Escolha outra nota mínima: esta não vale mais para a função.",
    saldo: wallet !== null && total > wallet && "O saldo desta unidade não cobre a missão.",
  };
  const wrong = Object.keys(errors).find((k) => errors[k]);
  const twin = roleId && here.find((m) => m.role === roleId && days.some((date) => overlaps(m, { date, start, hours })));
  const full = {
    role: roleId, place: settings.nome, unit: place?.nome || "", start, hours, seats, days, rate, needs, perks, bonus, address: place?.endereco || "",
    notes: [notes.trim(), place?.chegada, who && `Procure ${who.nome.split(" ")[0]} na chegada.`].filter(Boolean).join(" "),
  };
  const used = monthCost(own, day);
  const inMonth = cost(days.filter((d) => monthKey(d) === monthKey(day)).length);
  const limit = Number(settings.limite);
  const over = limit > 0 && inMonth > 0 ? used.done + used.booked + inMonth - limit : 0;

  // A última publicada, pela hora da publicação. Os dias de uma mesma vez têm a mesma hora: vale o primeiro.
  const now = `${today()}T24`;
  const last = live.filter((m) => m.at && m.at < now).sort((a, b) => b.at.localeCompare(a.at))[0] || live.at(-1);
  const load = (old, was) => {
    const [m, changed] = settle(old, unidades, was);
    set(shape(m));
    setNotes(changed);
    notify(changed.funcao || changed.onde || changed.valor || (days.length ? "Pronto. Confira os dias." : "Pronto. Agora escolha os dias."));
  };

  // As funções da tela não mudam de lugar enquanto a pessoa preenche.
  const [roles] = useState(() => byUse(own));
  const { blocked } = data.company;
  const crew = useMemo(() => knownPeople(ownMissions(missions, settings.unidades), blocked), [missions, settings.unidades, blocked]);

  const send = async () => {
    if (status !== "idle") return;
    setTried(true);
    clear();
    if (wrong) {
      const spot = root.current.querySelector(`[data-part="${wrong}"]`);
      spot.scrollIntoView({ block: "center", behavior: "smooth" });
      spot.focus({ preventScroll: true });
      return;
    }
    // total: se o preço da função ou a taxa mudou depois que a tela abriu, ninguém paga um valor que não viu.
    const done = await run(async () => {
      const ids = await act("publish", publish, { roleId, unit, days, start, hours, seats, notes: full.notes, needs, perks, bonus, rate: rate0, by: actor(settings).nome, address: full.address, prepaid: wallet !== null, total, ruleVersion: version });
      writeDraft(null);
      setSent({ ids, form });
    });
    if (done) window.scrollTo({ top: 0 });
  };
  const again = () => { setSent(null); setTried(false); set({ days: [], notes: "" }); };
  const useModel = (mid) => { const m = modelos.find((x) => x.id === mid); load(m, m.seen); };
  const dropModel = async (mid) => { if (await removing.run(() => act("dropModel", () => save("modelos", modelos.filter((x) => x.id !== mid))))) notify("Modelo apagado."); };
  const saveModel = () => act("saveModel", () => {
    if (modelos.length >= MODELS_MAX) throw Object.assign(new Error(`São até ${MODELS_MAX} modelos. Apague um para guardar outro.`), { code: "modelos-demais", status: 422 });
    save("modelos", [{ id: Date.now(), ...shape(sent.form), seen: rateOf(sent.form.roleId, sent.form.rate).rate }, ...modelos]);
  });
  const failed = problem && (
    <Problem problem={problem} onRetry={send} onRefresh={() => window.location.replace(window.location.pathname)}>
      <p>Nada foi publicado{days.length > 1 ? ", em nenhum dos dias" : ""}. O que você preencheu continua aqui.</p>
    </Problem>
  );

  if (sent) {
    return <Published ids={sent.ids} missions={own} known={modelos.some((m) => same(m, sent.form))} onModel={saveModel} onAgain={again} />;
  }

  const workdays = Array.from({ length: 14 }, (_, i) => addDays(day, i + 1)).filter((d) => ![0, 6].includes(parse(d).getDay())).slice(0, 5);
  const weekend = Array.from({ length: 7 }, (_, i) => addDays(day, i)).filter((d) => [0, 6].includes(parse(d).getDay()));
  const part = (name) => ({ "data-part": name, tabIndex: -1, "aria-labelledby": `${id}${name}`, className: `${styles.card} ${styles[name]} ${tried && errors[name] ? styles.wrong : ""}` });
  const fault = (name) => { const text = warned[name === "oferta" && warned.valor ? "valor" : name] || (tried && errors[name]); return text && <p role="alert" className={styles.error}>{text}</p>; };

  return (
    <>
      <div ref={root} className={styles.screen}>
        <div className={styles.form}><div className={styles.grid}>
          <div className={styles.title}>
            <PageHead title="Publicar missão" />
          {(last || modelos.length > 0) && (
            <div className={styles.models} role="group" aria-label="Começar por uma pronta">
              {last && <span className={styles.model}><button type="button" onClick={() => load(fromMission(last), baseOf(last))}><Icon name="turn" size={22} /><span><strong>Repetir a última</strong>{role(last.role).name}, {time(last)}</span></button></span>}
              {modelos.length > 0 && <span className={styles.model}><button type="button" onClick={() => setSheet("modelos")}><Icon name="save" size={22} /><span><strong>Usar um modelo</strong>{plural(modelos.length, "salvo", "salvos")}</span></button></span>}
            </div>
          )}
          </div>

          <section data-guia="publicar" {...part("funcao")}>
            <h2 id={`${id}funcao`}>Quem você precisa?</h2>
            {fault("funcao")}
            <ul className={styles.roles}>
              {some(roles, MAIN, roleId).map((r) => (
                <li key={r.id}><button type="button" aria-pressed={r.id === roleId} onClick={() => pickRole(r.id)}><RoleArt role={r.id} className={styles.art} /><strong>{r.name}</strong><span>{byHour(r.rate)}</span>{r.seal && <em>Especial</em>}</button></li>
              ))}
              <li><button type="button" onClick={() => setSheet("funcoes")}><span className={styles.plus}><Icon name="search" size={30} /></span><strong>Ver todas</strong><span>{roles.length} funções</span></button></li>
            </ul>
            <RoleNote key={roleId} roleId={roleId} />
          </section>

          <section {...part("dias")}>
            <h2 id={`${id}dias`}>Quando?</h2>
            {fault("dias")}
            <div className={styles.fast} role="group" aria-label="Atalhos de dias">
              <button type="button" onClick={() => setDays([...days, addDays(day, 1)])}>Amanhã</button>
              <button type="button" onClick={() => setDays([...days, ...workdays])}>Seg a sex</button>
              <button type="button" onClick={() => setDays([...days, ...weekend])}>Sáb e dom</button>
            </div>
            <MonthCalendar month={month} first={monthKey(day)} last={monthKey(end)} min={day} trim fill picked={days} marked={here.map((m) => m.date)} onMonth={setMonth}
              onPick={(d) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d])} />
            <div className={styles.under}>
              {here.some((m) => m.date >= day) && <p><i aria-hidden="true" />Já tem missão nesta unidade</p>}
              {days.length > 0 && <span><button type="button" onClick={() => setDays([...days, ...days.map((d) => addDays(d, 7))])}>Repetir na outra semana</button><button type="button" onClick={() => setDays([])}>Limpar</button></span>}
            </div>
          </section>

            <section {...part("onde")}>
              <h2 id={`${id}onde`}>Onde?</h2>
              {fault("onde")}
              <ul className={styles.units}>
                {some(unidades, UNITS, unit).map((u) => (
                  <li key={u.id}><button type="button" title={u.nome} aria-pressed={u.id === unit} onClick={() => set({ unit: u.id, contact: "" })}><Icon name={u.id === unit ? "check" : "pin"} size={22} /><span><strong>{u.nome}</strong><span>{u.endereco}</span></span></button></li>
                ))}
                {unidades.length > UNITS + 1 && <li><button type="button" className={styles.all} onClick={() => setSheet("unidades")}><Icon name="search" size={22} /><span><strong>Ver todas</strong>{unidades.length} unidades</span></button></li>}
                {!unidades.length && can(settings, "conta") && <li><Link className={styles.all} href="/empresa/conta?aba=unidades"><Icon name="plus" size={22} /><span><strong>Cadastrar unidade</strong>É o endereço que a pessoa recebe.</span></Link></li>}
              </ul>
              {!unidades.length && !can(settings, "conta") && <p className={styles.soft}>Nenhuma unidade cadastrada para você. {askText(settings, "conta")}</p>}
              {place?.chegada && <p className={styles.soft}><strong>Na chegada:</strong> {place.chegada}</p>}
              {place && !place.chegada && can(settings, "conta") && <p className={styles.soft}>Explique por onde entrar em <Link href="/empresa/conta?aba=unidades">Unidades</Link>. Isso evita atraso.</p>}
            </section>

            <section {...part("horario")}>
              <h2 id={`${id}horario`}>Horário e pessoas</h2>
              {fault("horario")}
              <Hours form={form} set={set} rules={rules} />
            </section>

          <section {...part("oferta")}>
            <h2 id={`${id}oferta`}>O que a loja oferece?</h2>
            {fault("oferta")}
            <Offer form={form} set={set} rules={rules} />
          </section>

          <section {...part("requisitos")}>
            <h2 id={`${id}requisitos`}>Quem pode reservar?</h2>
            {fault("requisitos")}
            <Needs form={form} set={set} rules={rules} known={crew.length} seats={seats} fits={roleId ? reach(crew, roleId, needs, data) : 0} any={!!needs || !!role(roleId)?.seal || !!role(roleId)?.training} />
          </section>

          <section {...part("detalhes")}>
            <h2 id={`${id}detalhes`}>O que a pessoa precisa saber?</h2>
            <div className={styles.always}>
              <p><strong>Toda missão já avisa:</strong></p>
              <ul className={styles.facts}>{remindersOf({ role: form.roleId, perks: form.perks }).map(([k, t]) => <li key={k}><Icon name="check" size={20} />{t}</li>)}</ul>
            </div>
            <div className={styles.details}>
              <div className={styles.field}>
                <label htmlFor={`${id}t`}>Recado <span>(opcional)</span></label>
                <textarea id={`${id}t`} rows={4} maxLength={MAX_TEXT} value={notes} placeholder="Ex.: abastecer o corredor de bebidas." onChange={(e) => set({ notes: e.target.value })} />
                <div className={styles.ideas} role="group" aria-label="Frases prontas">
                  {IDEAS.map(([name, t]) => <button key={t} type="button" aria-pressed={notes.includes(t)} onClick={() => set({ notes: (notes.includes(t) ? notes.replace(t, "").replace(/ {2,}/g, " ").trim() : `${notes.trim()} ${t}`.trim()).slice(0, MAX_TEXT) })}>{name}</button>)}
                </div>
              </div>
              <div className={styles.field}>
                <h3>Quem recebe na loja?</h3>
                <Chips label="Quem recebe" options={[["", "Equipe da loja"], ...some(people, PEOPLE, contact).map((g) => [g.id, g.nome]), ...(people.length > PEOPLE + 1 ? [["*", `Ver todos (${people.length})`]] : [])]} value={who ? contact : ""} onChange={(v) => (v === "*" ? setSheet("gestores") : set({ contact: v }))} />
                <p className={styles.soft}>O primeiro nome vai junto com o recado.</p>
              </div>
            </div>
          </section>
        </div></div>

        <Summary mission={full} people={sum(each, days.length)} pct={rules.COMPANY_FEE} fee={sum(feeOf(each, rules.COMPANY_FEE), days.length)} total={total} opens={opensText(later, days.length, rules.BOOK_AHEAD)} over={over} wallet={wallet} ask={can(settings, "dinheiro") ? "" : askText(settings, "dinheiro", unit)} askLimit={limitOf(settings) ? "" : askText(settings, "dinheiro", "")} failed={failed} twin={twin && `${dayShort(twin.date)}, ${time(twin)}`} status={status} tried={tried} wrong={wrong && errors[wrong]} onPreview={() => setSheet("previa")} onSend={send} />
      </div>
      {sheet === "previa" && <PreviewSheet mission={full} onClose={() => setSheet("")} />}
      {sheet === "funcoes" && (
        <PickSheet title="Quem você precisa?" search="Buscar função" value={roleId} onPick={pickRole} onClose={() => setSheet("")}
          items={ROLES.filter((r) => roleOpen(r.id)).map((r) => ({ id: r.id, name: r.name, text: byHour(r.rate), art: <RoleArt role={r.id} className={styles.pickArt} />, tag: r.seal ? `Especial: conquista ${sealName(r.seal)}` : r.training ? "Pede curso" : "" }))}>
          <p className={styles.soft}>Não achou a função? <Link href="/empresa/configuracoes?topico=ajuda">Peça ao suporte</Link>.</p>
        </PickSheet>
      )}
      {sheet === "unidades" && <PickSheet title="Onde?" search="Buscar por nome ou endereço" value={unit} items={unidades.map((u) => ({ id: u.id, name: u.nome, text: u.endereco }))} onPick={(v) => set({ unit: v, contact: "" })} onClose={() => setSheet("")} />}
      {sheet === "gestores" && <PickSheet title="Quem recebe?" search="Buscar gestor" value={contact} items={people.map((g) => ({ id: g.id, name: g.nome, text: g.email }))} onPick={(v) => set({ contact: v })} onClose={() => setSheet("")} />}
      {sheet === "modelos" && <PickSheet title="Modelos" search="Buscar por função ou unidade" items={modelos.map((m) => ({ id: m.id, name: role(m.roleId)?.name || "Função a escolher", text: [unidades.find((u) => u.id === m.unit)?.nome, time(clean(m)), plural(m.seats, "pessoa", "pessoas")].filter(Boolean).join(", "), tag: role(m.roleId) && !roleOpen(m.roleId) ? "Esta função não recebe missões novas" : "" }))} onPick={useModel} onRemove={dropModel} onClose={() => { removing.clear(); setSheet(""); }}><Problem problem={removing.problem} /></PickSheet>}
    </>
  );
}
