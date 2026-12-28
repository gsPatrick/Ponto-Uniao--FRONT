"use client";
/** AdminHome: o que fazer, para quem e quando; depois, as contas e como vai o negócio. A ordem no código é a do celular. */
import { useEffect, useMemo, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import HeadTools from "@/components/app/HeadTools/HeadTools";
import { PageHead } from "@/components/app/Page/Page";
import { QuickList } from "@/components/worker/WorkerHome/Cards";
import Notices from "@/components/app/Notices/Notices";
import { addSeen } from "@/lib/seen";
import useAdminHome from "@/hooks/useAdminHome";
import useSettings from "@/hooks/useSettings";
import { agendaOf } from "@/lib/admin/agenda";
import { didText, logText } from "@/lib/admin/log";
import { hrefOf } from "@/lib/admin/menu";
import { adminNotices, ago, inLine, waiting } from "@/lib/admin/queues";
import { parse } from "@/lib/missions";
import { badge } from "@/lib/touch";
import { useConfig } from "@/services/config";
import { StartCard } from "@/components/admin/AdminStart/AdminStart";
import useStart from "@/hooks/useStart";
import { missingOf } from "@/lib/admin/start";
import { sampleOn } from "@/services/sample";
import NoKey from "@/components/admin/AdminMoney/NoKey";
import Agenda from "./Agenda";
import { Low, Queues, Shops, Today } from "./Lists";
import { Gain, Hold, Income, Ledger, Pay } from "./Money";
import Moves from "./Moves";
import styles from "./AdminHome.module.css";

const ACCOUNT = "/admin/configuracoes";
const num = (n) => n.toLocaleString("pt-BR");
const hello = () => { const h = new Date().getHours(); return h < 5 || h > 17 ? "Boa noite" : h < 12 ? "Bom dia" : "Boa tarde"; };
const QUICK = [
  { icon: "bell", name: "Avisos", text: "O que chega para você", href: `${ACCOUNT}?topico=avisos` },
  { icon: "lock", name: "Segurança", text: "Senha e aparelhos", href: `${ACCOUNT}?topico=seguranca` },
  { icon: "look", name: "Personalização", text: "Tema, menu e texto", href: `${ACCOUNT}?topico=personalizacao` },
  { icon: "help", name: "Ajuda", text: "O que as pessoas leem", href: `${ACCOUNT}?topico=ajuda` },
];

export default function AdminHome() {
  const [settings, save] = useSettings();
  const data = useAdminHome(), { limites } = useConfig();
  const [hidden, setHidden] = useState(settings.ocultar);
  const start = useStart().list, left = start && !sampleOn() ? missingOf(start) : []; // no guia, os dados são de exemplo
  const [bell, setBell] = useState(false); // a folha de avisos aberta
  const { filas, itens, numeros, contas } = data;
  const agenda = useMemo(() => agendaOf(itens, { prazoDosDados: limites.prazoDosDados }), [itens, limites.prazoDosDados]);
  const news = adminNotices(filas, settings).map((n) => ({ ...n, href: hrefOf({ id: n.id.split(":")[0] }) }));
  const unread = news.filter((n) => !settings.lidos.includes(n.id)).map((n) => n.id);
  useEffect(() => badge(unread.length), [unread.length]);
  const span = Math.round((parse(data.periodo.ate) - parse(data.periodo.de)) / 864e5) + 1;
  const pct = (n) => (n === null ? "Sem dados" : `${n}%`), note = (n) => (n === null ? "Sem dados" : n.toLocaleString("pt-BR", { minimumFractionDigits: 1 }));
  const numbers = [
    ["Autônomos", num(contas.autonomos), contas.autonomosNovos], ["Empresas", num(contas.empresas), contas.empresasNovas],
    ["Lugares abertos", num(data.hoje.vagasAbertas), 0, "Em todas as missões"], ["Lugares preenchidos", pct(numeros.preenchimento)],
    ["Presença", pct(numeros.presenca)], ["Nota das pessoas", note(numeros.notaPessoas), 0, `Lojas: ${note(numeros.notaLojas).toLowerCase()}`],
  ];
  const card = (name) => `${styles.card} ${styles[name]}`;
  return (
    <>
      <PageHead title={inLine(hello(), settings.nome.trim().split(" ")[0])}>
        <HeadTools fresh={unread.length} onNews={() => setBell(true)} href={`${ACCOUNT}?topico=conta`} label="Seus dados e foto" name={settings.nome || settings.email || "Admin"} photo={settings.foto} />
      </PageHead>
      {left.length > 0 ? <StartCard left={left} /> : !sampleOn() && <NoKey />}
      <div className={styles.home}>
        <Pay filas={filas} semChave={data.semana.semChave} hidden={hidden} onHide={() => setHidden(!hidden)} hrefOf={hrefOf} className={styles.pay} />
        <Agenda key={settings.volume} rows={agenda} count={waiting(filas)} broken={data.tarefasComFalha} hidden={hidden} hrefOf={hrefOf} className={card("agenda")} />
        <Income filas={filas} hrefOf={hrefOf} hidden={hidden} className={card("income")} />
        <Today missoes={data.missoes} hoje={data.hoje} className={card("day")} />
        <Low baixos={data.baixos} hidden={hidden} className={card("low")} />
        <Hold caixa={data.caixa} hidden={hidden} className={card("hold")} />
        <Gain ganho={data.ganho} hidden={hidden} className={card("gain")} />
        <Ledger conta={data.conta} periodo={data.periodo} hidden={hidden} className={card("ledger")} />
        <Shops ganho={data.ganho} hidden={hidden} className={card("shops")} />
        <Queues hrefOf={hrefOf} filas={filas} count={waiting(filas)} className={card("queues")} />

        <section className={card("numbers")}>
          <h2>Pessoas e lojas em {span} dias</h2>
          <dl>
            {numbers.map(([name, value, more, text]) => <div key={name}><dt>{name}</dt><dd>{value}{more > 0 ? <small>+{num(more)} em {span} dias</small> : text && <small>{text}</small>}</dd></div>)}
          </dl>
        </section>
        <Moves days={data.porDia} period={data.periodo} className={card("moves")} />

        <section className={card("log")}>
          <h2>Últimas ações</h2>
          {data.acoes.length ? (
            <ul className={styles.rows}>
              {data.acoes.map((a) => <li key={a.id}><BrandMark state="join" /><span><strong>{didText(a.acao)}</strong>{logText(a, hidden)}</span><time dateTime={a.em}>{ago(a.em)}</time></li>)}
            </ul>
          ) : <div className={styles.calm}><BrandMark state="empty" /><p>O que você e a equipe fizerem fica guardado aqui, com o dia e a hora.</p></div>}
        </section>
        <div className={styles.quick}><QuickList items={QUICK} /></div>
      </div>
      {bell && <Notices area="admin" list={news} seen={settings.lidos} onSeen={(ids) => save("lidos", addSeen(settings.lidos, ids))} onTurnOn={settings.canalApp ? undefined : () => save("canalApp", true)} onClose={() => setBell(false)} />}
    </>
  );
}
