"use client";
/** Início: o que espera pela equipe, do mais urgente ao menos, e como está o dinheiro. */
import Link from "next/link";
import Icon from "@/components/atoms/Icon/Icon";
import { Block, PageHead, Row, Rows } from "@/components/app/Page/Page";
import { Card, Deck, Money, Stack, State } from "@/components/equipe/Kit/Kit";
import { cents, sinceText, sum, when } from "@/lib/equipe/say";
import useTeam from "@/lib/equipe/useTeam";
import { count, monthKey } from "@/lib/missions";
import { brl } from "@/lib/themes";
import styles from "./Home.module.css";

export default function Home() {
  const v = useTeam();
  const { alertas, turmas, recargas, semana, antecipacoes, cadastros, disputas, pedidos } = v.filas;
  const late = antecipacoes.filter((a) => a.prazo.late).length;
  const all = recargas.length + semana.length + antecipacoes.length + cadastros.length + disputas.length + pedidos.length + alertas.length + turmas.length;
  const tasks = [
    { name: "Antecipações", icon: "clock", n: antecipacoes.length, value: sum(antecipacoes, "total"), text: antecipacoes[0]?.prazo.text, bad: late > 0, href: "/equipe/dinheiro?aba=antecipacoes" },
    { name: "Recargas", icon: "wallet", n: recargas.length, value: sum(recargas, "valor"), text: recargas[0] && `A mais antiga chegou ${when(recargas[0].informadaEm).toLowerCase()}`, href: "/equipe/dinheiro?aba=recargas" },
    { name: "Pix da semana", icon: "qr", n: semana.length, value: sum(semana, "total"), text: "Faça no banco e marque aqui", href: "/equipe/dinheiro?aba=repasses" },
    { name: "Horas e faltas", icon: "list", n: disputas.length, text: "Pessoa e loja não concordam", href: `/equipe/missoes?aba=${disputas[0]?.tipo || "horas"}` },
    { name: "Cadastros", icon: "doc", n: cadastros.length, text: cadastros[0] && `O mais antigo chegou ${when(cadastros[0].enviadoEm).toLowerCase()}`, href: "/equipe/cadastros" },
    { name: "Pedidos", icon: "chat", n: pedidos.length, text: "Suporte, documentos e dados", href: "/equipe/pedidos" },
  ];
  const mes = monthKey(v.dia), won = cents(sum(v.ganhos.filter((x) => x.mes === mes), "taxa") + sum(v.adiantados.filter((x) => x.mes === mes), "taxa"));
  return (
    <>
      <PageHead title={all ? "Precisa de você" : "Tudo em dia"} text={all ? `${count(all, "item espera", "itens esperam")} a sua resposta.` : "Nada esperando agora. Quando algo chegar, aparece aqui."} />
      {alertas.length > 0 && <Link className={styles.alert} href="/equipe/contas?aba=suspeitas"><Icon name="shield" size={24} /><span><strong>{count(alertas.length, "suspeita aberta", "suspeitas abertas")}</strong>{sinceText(alertas[0].em, v.agora)} {alertas.some((a) => a.trava) ? "sem resposta. Enquanto isso, a pessoa não reserva." : "sem resposta."}</span><Icon name="next" /></Link>}
      {turmas.length > 0 && <Link className={styles.alert} href="/equipe/cursos"><Icon name="calendar" size={24} /><span><strong>{count(turmas.length, "turma para marcar", "turmas para marcar")}</strong>Diga quem veio e quem concluiu, para liberar a certificação.</span><Icon name="next" /></Link>}
      <ul className={styles.tasks}>
        {tasks.map((t) => (
          <li key={t.name}><Link href={t.href} className={t.n ? "" : styles.calm}>
            <span className={styles.top}><Icon name={t.icon} size={24} /><strong>{t.name}</strong><Icon name="next" /></span>
            <b>{t.n}</b>
            <span className={styles.foot}>{t.value > 0 && <em>{brl(t.value)}</em>}{t.n ? (t.bad ? <State tone="bad">{t.text}</State> : t.text) : "Tudo em dia"}</span>
          </Link></li>
        ))}
      </ul>
      <Block title="Dinheiro" action={<Link href="/equipe/dinheiro?aba=ganho">Ver o ganho</Link>}>
        <Deck>
          <Card dark title="Na sua conta, mas não é seu"><Money value={v.caixa.total} /><Stack parts={[{ name: "Saldo das empresas", value: v.caixa.saldo, tone: "a" }, { name: "Reservado em missões", value: v.caixa.reservado, tone: "b" }, { name: "Das pessoas", value: v.caixa.pessoas, tone: "c" }]} /></Card>
          <Card title="Ganho deste mês"><Money value={won} /><p>Taxa das missões com horas confirmadas e das antecipações pagas.</p></Card>
          <Card title="Para as pessoas"><Money value={v.caixa.pessoas} /><p>{brl(v.caixa.fila)} já em Pix esperando você e {brl(v.caixa.confirmado)} de horas confirmadas para os próximos.</p></Card>
        </Deck>
      </Block>
      <Block title="O que você fez" action={v.registro.length > 0 && <Link href="/equipe/registro">Ver tudo</Link>}>
        {v.registro.length ? <Rows>{v.registro.slice(0, 5).map((l) => <Row key={l.id} title={l.acao} text={`${l.alvo}. ${l.detalhe}`}>{when(l.em)}</Row>)}</Rows> : <p className={styles.none}>Cada ação sua no painel fica guardada aqui, com a hora.</p>}
      </Block>
    </>
  );
}
