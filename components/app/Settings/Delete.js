"use client";
/**
 * Delete: excluir a conta. Antes da senha, diz o que ainda segura a saída e o que acontece com quem está suspenso:
 * a conta fica inativada até a suspensão terminar, e só então os dados são apagados.
 * onDelete(resultado): null apagou; { situacao: "inativada", ate } só parou.
 */
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { useShell } from "@/components/app/AppShell/AppShell";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import useAction from "@/hooks/useAction";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { shortDate } from "@/lib/missions";
import { useRules } from "@/services/rules";
import { checkExit, deleteAccount } from "@/services/account";
import { act } from "@/services/act";
import { Secret, isWrong } from "./Password";
import styles from "./Sheets.module.css";

const WORD = "EXCLUIR";
const MONEY = "Ver saldo e gastos"; // com fatura mensal, "Ver faturas"
/** Onde se resolve cada pendência. O id é o da API. */
const WAY = {
  autonomo: { missao: ["/autonomo/missoes", "Ver missões"], horas: ["/autonomo/missoes", "Ver missões"], receber: ["/autonomo/ganhos", "Ver ganhos"], contestacao: ["/autonomo/ganhos", "Ver ganhos"] },
  empresa: {
    "unico-responsavel": ["/empresa/conta?aba=gestores", "Ver gestores"], missao: ["/empresa/missoes", "Ver missões"], horas: ["/empresa/missoes?aba=conferir", "Conferir horas"], gasto: ["/empresa/faturas", MONEY],
    contestacao: ["/empresa/faturas", MONEY], fatura: ["/empresa/faturas", MONEY], credito: ["/empresa/configuracoes?topico=ajuda", "Falar com o suporte"], saldo: ["/empresa/configuracoes?topico=ajuda", "Falar com o suporte"],
  },
};
const TEXT = {
  autonomo: "Seus dados e documentos serão apagados. Não dá para desfazer.",
  empresa: "O seu acesso e os seus dados serão apagados. A empresa continua com os outros responsáveis. Não dá para desfazer.",
};
const until = (ate) => (ate ? `até ${shortDate(ate)}` : "até a equipe concluir a análise");

export default function DeleteSheet({ onDelete, onClose }) {
  const { area } = useShell();
  const { BILLING } = useRules().values;
  const [, , store] = useSettings();
  const [exit, setExit] = useState(null); // { pendencias, inativada }
  const [text, setText] = useState("");
  const [senha, setSenha] = useState("");
  const [tried, setTried] = useState(false);
  const [stopped, setStopped] = useState(null);
  const look = useAction();
  const { run, status, problem, clear } = useAction();
  const { run: runLook } = look;
  const check = useCallback(() => runLook(async () => setExit(await checkExit(area, store))), [runLook, area, store]);
  useEffect(() => { check(); }, [check]);

  const ready = text.trim().toUpperCase() === WORD;
  const go = async () => {
    setTried(true);
    if (!ready || !senha) return;
    let result = null;
    const done = await run(async () => {
      try { result = await act("deleteAccount", deleteAccount, area, store, { senha, confirmacao: WORD }); }
      catch (e) { if (e.pendencias) setExit({ pendencias: e.pendencias, inativada: null }); throw e; } // surgiu depois de abrir a folha
    });
    if (!done) return;
    if (result) setStopped(result); else onDelete(null);
  };
  if (stopped) return (
    <Sheet title="Pedido recebido" onClose={() => onDelete(stopped)}>
      <div className={styles.now} role="status"><BrandMark state="loading" /><p><strong>Conta inativada</strong>{`Fica assim ${until(stopped.ate)}.`}</p></div>
      <p>Ninguém entra nela nesse período. Depois, os seus dados são apagados sozinhos e você recebe um e-mail.</p>
      <Button full onClick={() => onDelete(stopped)}>Sair</Button>
    </Sheet>
  );
  const held = exit?.pendencias || [];
  return (
    <Sheet title="Excluir conta" onClose={onClose}>
      {!exit ? <><Problem problem={look.problem} onRetry={check} />{look.status === "loading" && <p role="status">Conferindo a sua conta.</p>}</>
        : held.length > 0 ? (
          <>
            <p role="status">{held.length === 1 ? "Falta resolver isto antes de excluir." : `Falta resolver ${held.length} coisas antes de excluir.`}</p>
            <ul className={styles.held}>
              {held.map(({ id, texto }) => { const way = WAY[area][id]; return <li key={id}><p>{texto}</p>{way && <Link href={way[0]} onClick={onClose}>{way[1] === MONEY && BILLING ? "Ver faturas" : way[1]}</Link>}</li>; })}
            </ul>
            <Problem problem={look.problem} onRetry={check} />
            <Button full variant="quiet" status={look.status} onClick={check}>Conferir de novo</Button>
          </>
        ) : (
          <form className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); go(); }}>
            {exit.inativada
              ? <div className={styles.now}><BrandMark state="loading" /><p><strong>{exit.inativada.ate ? "Suas reservas estão suspensas" : "A conta está em análise"}</strong>{`Se você excluir agora, a conta fica inativada ${until(exit.inativada.ate)}. Só depois os dados são apagados.`}</p></div>
              : <p>{TEXT[area]}</p>}
            {!LIVE && <p className={styles.note}>Demonstração: some só o que está salvo neste aparelho, e qualquer senha serve.</p>}
            <TextField label={`Para confirmar, escreva ${WORD}`} value={text} autoComplete="off" autoCapitalize="characters" state={tried && !ready ? "error" : "idle"} error={`Escreva ${WORD}, com todas as letras.`} onChange={(e) => { setText(e.target.value); setTried(false); }} />
            <Secret value={senha} error={isWrong(problem) ? problem.text : tried && !senha ? "Digite a sua senha." : ""} onChange={(v) => { setSenha(v); clear(); }} />
            {!isWrong(problem) && <Problem problem={problem} onRetry={go} />}
            <Button full type="submit" status={status} className={ready && senha ? styles.danger : styles.off}>{exit.inativada ? "Pedir a exclusão" : "Excluir de vez"}</Button>
          </form>
        )}
    </Sheet>
  );
}
