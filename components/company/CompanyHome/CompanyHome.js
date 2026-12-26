"use client";
/**
 * CompanyHome: o dia da loja em uma tela. A ordem no código é a do celular;
 * em telas maiores a grade reposiciona os blocos.
 */
import { badge } from "@/lib/touch";
import { useEffect, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Counter from "@/components/atoms/Counter/Counter";
import { fit } from "@/lib/bills";
import Icon from "@/components/atoms/Icon/Icon";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import HeadTools from "@/components/app/HeadTools/HeadTools";
import { PageHead } from "@/components/app/Page/Page";
import { SupportSheet } from "@/components/app/Settings/Sheets";
import Paged from "@/components/molecules/Paged/Paged";
import Select from "@/components/atoms/Select/Select";
import Segmented from "@/components/molecules/Segmented/Segmented";
import CompanyDay from "@/components/company/CompanyDay/CompanyDay";
import CompanyTeam from "@/components/company/CompanyTeam/CompanyTeam";
import { counted, todoOf, visible } from "@/components/company/CompanyTeam/state";
import { Checklist, QuickList } from "@/components/worker/WorkerHome/Cards";
import { NoticesSheet, SosSheet } from "@/components/worker/WorkerHome/Sheets";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { canPublish } from "@/lib/blocked";
import { ALL, byUnit, can, companyNotices, costMonths, isLive, limitOf, monthCost, numbers, prepaid, roleOpen, seenBills, teamOf, ratedOf, toRate, unitsOf, walletOf } from "@/lib/company";
import { ROLES, addDays, monthKey, monthName } from "@/lib/missions";
import { BILLING } from "@/lib/rules";
import { brl } from "@/lib/themes";
import { Balance, Limit, Months, Rate, Today, Units } from "./Cards";
import RolesSheet from "./RolesSheet";
import styles from "./CompanyHome.module.css";

const TODO = 5;
const TABS = 3; // com mais unidades, a escolha vira uma lista
const ACCOUNT = "/empresa/conta";
const MAIN = 7; // com o cartão Publicar, fecha linhas de 2, 4 ou 8
/** As funções que a empresa mais usa; sem histórico, as primeiras da lista. */
function mainRoles(list) {
  const used = (r) => list.filter((m) => m.role === r.id).length;
  const top = new Set(ROLES.filter((r) => roleOpen(r.id)).sort((a, b) => used(b) - used(a)).slice(0, MAIN));
  return ROLES.filter((r) => top.has(r));
}

export default function CompanyHome() {
  const data = useDemo();
  const { company, day } = data;
  const [chosen, setUnit] = useState(ALL);
  const [picked, setPicked] = useState(day);
  const [settings, save] = useSettings();
  const [open, setOpen] = useState(null);
  const [sheet, setSheet] = useState(null); // { id, fresh }

  const may = (what) => can(settings, what);
  const [money, account, publish, hours, rate] = ["dinheiro", "conta", "publicar", "horas", "avaliar"].map(may);
  const offers = canPublish(settings); // publish: o papel publica; offers: e nada na empresa impede agora
  const unidades = unitsOf(settings); // quem cuida de uma unidade só vê a dela
  const unit = unidades.some((u) => u.id === chosen) ? chosen : ALL;
  const every = visible(data.missions, settings);
  const list = unit === ALL ? every : every.filter((m) => m.unitId === unit);
  const todo = todoOf(list);
  useEffect(() => badge(todo.length), [todo.length]);
  const { done, booked } = monthCost(list, day);
  const n = numbers(list);
  const worked = list.reduce((t, m) => t + m.people.reduce((x, p) => x + (p.hoursOk ? counted(m, p) : 0), 0), 0);
  // Quem começou ontem à noite e ainda está na loja também vem hoje.
  const team = [...teamOf(list, addDays(day, -1)).filter(({ m }) => isLive(m)), ...teamOf(list, day)];
  const bill = BILLING && money && seenBills(company.invoices, settings).find((f) => f.status === "Em aberto");
  const mission = open && every.find((m) => m.id === open);
  const whole = monthCost(every, day);
  // O sino só leva o que a pessoa pode ver e resolver.
  const newsWith = (s) => companyNotices(every, s, bill, day).filter((x) => !x.mission || every.some((m) => m.id === x.mission));
  const news = newsWith(settings);
  const fresh = news.filter((x) => !settings.lidos.includes(x.id)).map((x) => x.id);
  // Com o sino desligado, a lista traz só os obrigatórios: eles se somam aos já lidos, para os outros não voltarem como novos.
  const openNews = () => { setSheet({ id: "avisos", fresh }); const seen = news.map((x) => x.id); save("lidos", settings.canalApp ? seen : [...new Set([...settings.lidos, ...seen])]); };
  const turnOn = () => { const ids = newsWith({ ...settings, canalApp: true }).map((x) => x.id); setSheet({ id: "avisos", fresh: ids.filter((id) => !settings.lidos.includes(id)) }); save("canalApp", true); save("lidos", ids); };
  const close = () => setSheet(null);
  const quick = [
    offers ? { icon: "plus", name: "Publicar", text: "Uma missão nova", href: "/empresa/nova" } : { icon: "list", name: "Missões", text: "Equipe e valores", href: "/empresa/missoes" },
    account ? { icon: "user", name: "Gestores", text: "Quem cuida de cada unidade", href: `${ACCOUNT}?aba=gestores` }
      : money ? { icon: "wallet", name: prepaid(settings) ? "Saldo" : "Faturas", text: "Valores e pagamentos", href: "/empresa/faturas" }
        : { icon: "clock", name: "Conferir", text: "Horas de quem trabalhou", href: "/empresa/missoes?aba=conferir" },
    { icon: "help", name: "Problema", text: "Falta, horas ou conduta", onClick: () => setSheet({ id: "problema" }) },
    { icon: "phone", name: "Emergência", text: "SAMU, Bombeiros e Polícia", onClick: () => setSheet({ id: "sos" }) },
  ];
  // Cada papel tem os próprios blocos, e a grade fecha sem buraco.
  const view = account ? "" : money ? styles.finance : styles.manager;
  const steps = [
    { id: "logo", name: "Colocar a logo", text: "Aparece no menu e no Início.", done: !!settings.foto, href: ACCOUNT },
    { id: "chegada", name: "Explicar a chegada", text: "Por onde entrar em cada unidade.", done: unidades.every((u) => u.chegada), href: `${ACCOUNT}?aba=unidades` },
    { id: "sobre", name: "Apresentar a empresa", text: "Quem reserva quer saber onde vai.", done: !!settings.sobre, href: ACCOUNT },
    { id: "gestor", name: "Convidar um gestor", text: "Para dividir o cuidado das unidades.", done: settings.gestores.length > 1, href: `${ACCOUNT}?aba=gestores` },
  ];
  const units = [{ id: ALL, name: "Todas" }, ...unidades.map((u) => ({ id: u.id, name: u.nome }))];

  return (
    <>
      <PageHead title={settings.nome}>
        <HeadTools fresh={fresh.length} onNews={openNews} href={ACCOUNT} label="Dados e logo da empresa" name={settings.nome} photo={settings.foto} />
        {unidades.length > 1 && (
          <div className={styles.units}>
            {unidades.length > TABS
              ? <Select label="Unidade" options={units.map((u) => [u.id, u.name])} value={unit} onChange={setUnit} />
              : <Segmented label="Unidade" options={units} value={unit} onChange={setUnit} />}
          </div>
        )}
      </PageHead>

      <div className={`${styles.home} ${view} ${publish && !offers ? styles.still : ""}`}>
        <div className={styles.day}><CompanyDay missions={list} day={day} picked={picked} publish={offers} onDay={setPicked} onMission={setOpen} /></div>
        <div className={styles.quick}><QuickList items={quick} /></div>

        <div className={styles.side}>
        {hours && <section className={`${styles.todo} ${styles.card}`}>
          <div className={styles.head}><h2>{todo.length ? "Precisa de você" : "Tudo em dia"}</h2><Link href="/empresa/missoes">Ver missões</Link></div>
          {todo.length ? (
            <Paged items={todo} size={TODO} label="Páginas do que precisa de você" reset={unit} className={styles.fill}>{(part) => <ul>
              {part.map((t) => (
                <li key={t.id}><button type="button" onClick={() => setOpen(t.mission)}>
                  <BrandMark state="empty" /><span><strong>{t.title}</strong>{t.text}</span><Icon name="next" />
                </button></li>
              ))}
            </ul>}</Paged>
          ) : <div className={styles.calm}><BrandMark state="join" /><p>Nenhuma hora para confirmar e nenhum lugar urgente.</p></div>}
        </section>}
        <div className={styles.today}><Today team={team} onMission={setOpen} /></div>
        </div>

        {offers && <section className={styles.roles}>
          <div className={styles.head}><h2>De quem você precisa?</h2><button type="button" onClick={() => setSheet({ id: "funcoes" })}>Ver todas<span className="sr-only"> as funções</span></button></div>
          <ul>
            {mainRoles(every).map((r) => (
              <li key={r.id}><Link href={`/empresa/nova?funcao=${r.id}`}><RoleArt role={r.id} className={styles.art} /><strong>{r.name}</strong><span>{brl(r.rate)} por hora</span></Link></li>
            ))}
            <li><Link href="/empresa/nova" className={styles.blank}><span className={styles.plus}><Icon name="plus" size={34} /></span><strong>Publicar</strong><span>Começar do zero</span></Link></li>
          </ul>
        </section>}

        {money && <section className={`${styles.bill} ${styles.card}`}>
          {prepaid(settings) && <Balance units={unidades.filter((u) => unit === ALL || u.id === unit).map((u) => ({ ...u, value: walletOf(data, u.id) }))} />}
          {!prepaid(settings) && <>
            <div>
              <h2 className={styles.label}>{monthName(monthKey(day))}, até agora</h2>
              <p className={styles.value} style={fit(done)}><Counter value={done} /></p>
              <p className={styles.soft}>Mais <Counter value={booked} /> em missões reservadas.</p>
            </div>
            {limitOf(settings) > 0 && <Limit limit={limitOf(settings)} edit={account} {...whole} />}
          </>}
          {/* Fatura antiga continua valendo, mesmo para quem passou a pagar antes. */}
          {bill && <Link href={`/empresa/faturas?fatura=${bill.id}`} className={styles.due}><span><strong>Fatura em aberto</strong>{monthName(monthKey(day, -bill.month))}</span><b>{brl(bill.total)}</b><Icon name="next" /></Link>}
        </section>}

        <div className={styles.places}><Units units={byUnit(every, unidades, day)} picked={unit} edit={account} onPick={(id) => setUnit(id === unit ? ALL : id)} /></div>
        {money && <div className={styles.months}><Months months={costMonths(seenBills(company.invoices, settings), day, whole.done)} /></div>}
        {rate && <div className={styles.rate}><Rate queue={toRate(list)} given={ratedOf(list)} onMission={setOpen} /></div>}
        {account && <div className={styles.steps}><Checklist title="Complete a sua conta" full="Conta completa" steps={steps} /></div>}

        <section className={`${styles.numbers} ${styles.card}`}>
          <h2>Sua equipe</h2>
          <dl>
            <div><dt>Lugares ocupados</dt><dd>{n.taken} <small>de {n.seats}</small></dd></div>
            <div><dt>Pessoas</dt><dd>{n.people}</dd></div>
            <div><dt>Horas confirmadas</dt><dd>{worked.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</dd></div>
            <div><dt>Nota média dada</dt><dd>{n.rating}</dd></div>
          </dl>
        </section>

        <aside className={styles.care}>
          <BrandMark state="rest" />
          <p><strong>Quem vem trabalha por conta própria.</strong> A pessoa escolhe a missão e cuida da própria segurança, do deslocamento e dos impostos.</p>
          <a href="/conta-propria" target="_blank" rel="noopener">Entender melhor<span className="sr-only"> (abre em outra aba)</span></a>
        </aside>
      </div>
      {mission && <CompanyTeam key={mission.id} mission={mission} onClose={() => setOpen(null)} />}
      {sheet?.id === "avisos" && <NoticesSheet area="empresa" list={news} fresh={sheet.fresh} onTurnOn={settings.canalApp ? undefined : turnOn} onMission={(id) => { close(); setOpen(id); }} onClose={close} />}
      {sheet?.id === "funcoes" && <RolesSheet onClose={close} />}
      {sheet?.id === "problema" && <SupportSheet kind="problema" onClose={close} />}
      {sheet?.id === "sos" && <SosSheet contact={false} onClose={close} />}
    </>
  );
}
