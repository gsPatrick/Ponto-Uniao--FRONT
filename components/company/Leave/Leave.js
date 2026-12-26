"use client";
/** Deixar a empresa: o gestor tira o próprio acesso. O que ele fez continua com o nome dele. Quem é o último Responsável lê por que não pode e o que fazer. */
import { useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { useShell } from "@/components/app/AppShell/AppShell";
import Problem from "@/components/app/Problem/Problem";
import { Secret, isWrong } from "@/components/app/Settings/Password";
import styles from "@/components/app/Settings/Sheets.module.css";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { actor } from "@/lib/company";
import { act } from "@/services/act";
import { leaveCompany, leaveStop } from "@/services/company";

export default function LeaveSheet({ settings, onClose }) {
  const { leave } = useShell();
  const { run, status, problem, clear } = useAction();
  const [senha, setSenha] = useState("");
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState(false);
  const wrong = isWrong(problem);
  const stop = !done && leaveStop(settings);
  const out = (e) => leave({ currentTarget: e?.currentTarget || document.body });
  const go = async () => {
    setTried(true);
    if (!senha) return;
    if (await run(() => act("leaveCompany", leaveCompany, senha))) setDone(true);
  };
  if (done) return (
    <Sheet key="saiu" title="Você saiu da empresa" onClose={() => out()}>
      <div className={styles.now} role="status"><BrandMark state="join" /><p><strong>Acesso encerrado</strong>{`Em todos os aparelhos. ${settings.nome} continua com os outros gestores.`}</p></div>
      <p>Para voltar, peça outro convite a um Responsável.</p>
      <Button full onClick={out}>Concluir</Button>
    </Sheet>
  );
  if (stop) return (
    <Sheet title="Deixar a empresa" onClose={onClose}>
      <div className={styles.now}><BrandMark state="empty" /><p><strong>Agora não dá</strong>Você é a única pessoa Responsável que já entrou. A empresa não pode ficar sem ninguém.</p></div>
      <p>{stop.others ? "Em Gestores, abra outra pessoa e troque o papel dela para Responsável. Depois, volte aqui." : "Em Gestores, convide outra pessoa. Quando ela entrar, troque o papel dela para Responsável e volte aqui."}</p>
      <Button full as={Link} href="/empresa/conta?aba=gestores" onClick={onClose}>Ver gestores</Button>
      <p className={styles.note}>Se a empresa vai parar de usar o Ponto União, <Link href="/empresa/conta" onClick={onClose}>encerre a empresa em Conta</Link>.</p>
    </Sheet>
  );
  return (
    <Sheet title="Deixar a empresa" onClose={onClose}>
      {(close) => (
        <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); go(); }}>
          <p>{`${actor(settings).nome}, você perde o acesso a ${settings.nome} agora, em todos os aparelhos. Não dá para desfazer sozinho.`}</p>
          <p>O que você publicou, confirmou e pediu continua no histórico, com o seu nome.</p>
          <Secret value={senha} error={wrong ? problem.text : tried && !senha ? "Digite a sua senha." : ""} onChange={(v) => { setSenha(v); clear(); }} />
          {!wrong && <Problem problem={problem} onRetry={go} onRefresh={close} />}
          <Button full type="submit" status={status} className={senha ? styles.danger : styles.off}>Deixar a empresa</Button>
          {!LIVE && <p className={styles.note}>Demonstração: qualquer senha serve, e ao entrar de novo você usa a conta de outro gestor.</p>}
        </form>
      )}
    </Sheet>
  );
}
