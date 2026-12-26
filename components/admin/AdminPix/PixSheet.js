"use client";
/** Um Pix por dentro: a chave, de quais missões veio, a taxa, o histórico da pessoa e o que dá para fazer. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { KEY_TYPE, flagsOf, isLate, partError, reais, typeName, whenText } from "@/lib/admin/pix";
import { ago } from "@/lib/admin/queues";
import { plural } from "@/lib/company";
import { dayShort, spanText, time } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { assumePix, isStuck, releasePix, resendPix, returnedPix, showKey } from "@/services/admin/pix";
import styles from "@/components/admin/Kit/Detail.module.css";

const LAST = 6;
const MIN = 5; // letras do motivo, como na API
function Key({ pix }) {
  const [key, setKey] = useState(""); // fica só nesta folha e some ao fechar
  const { run, status, problem } = useAction();
  const see = () => run(async () => setKey(await act("showKey", showKey, pix.id)));
  const copy = async () => { try { await navigator.clipboard.writeText(key); notify("Chave copiada."); } catch { notify("Não deu para copiar. Selecione a chave e copie."); } };
  return (
    <div className={styles.key}>
      <span>Chave Pix{KEY_TYPE[pix.pixTipo] && `, ${KEY_TYPE[pix.pixTipo]}`}</span><strong>{key || pix.chave}</strong>
      {pix.situacao === "enviando" && (key ? <Button onClick={copy}>Copiar chave</Button> : <Button variant="secondary" status={status} onClick={see}>Ver chave</Button>)}
      {pix.situacao === "enviando" && !key && <small>Ver a chave inteira fica registrado com o seu nome.</small>}
      <Problem problem={problem} onRetry={see} />
    </div>
  );
}
/** O segundo passo das ações que pedem um motivo ou a senha. */
function Ask({ kind, pix, onBack, close }) {
  const [motivo, setMotivo] = useState(""), [senha, setSenha] = useState(""), { run, status, problem } = useAction();
  const [how, setHow] = useState("tudo"), [value, setValue] = useState("");
  const back = kind === "devolvido", part = back && how === "parte", wrong = part ? partError(pix, value) : "", ready = motivo.trim().length >= MIN && !wrong && (back || senha), whole = pix.total + pix.voltou, sum = reais(value);
  const send = async () => {
    if (!(await run(() => (back ? act("returnedPix", returnedPix, pix.id, motivo, part ? sum : undefined) : act("assumePix", assumePix, pix.id, senha, motivo))))) return;
    notify(back ? part ? "Devolução registrada. Essa parte entra no próximo Pix." : "Devolução registrada. O valor voltou para a pessoa receber." : "Agora este Pix é da equipe. Faça no banco e marque aqui."); close();
  };
  return (
    <form className={styles.ask} onSubmit={(e) => { e.preventDefault(); if (ready) send(); }}>
      {back && <Segmented label="Quanto voltou" options={[{ id: "tudo", name: "Voltou tudo" }, { id: "parte", name: "Uma parte" }]} value={how} onChange={setHow} />}
      <p>{part ? `O Pix de ${pix.nome} era de ${brl(whole)}. A parte que voltou entra no próximo Pix, e este continua em Feitos.` : back ? `O banco devolveu os ${brl(whole)} de ${pix.nome}? O valor volta para o que a pessoa tem a receber, e o Pix vai para Falharam.` : `O pagamento automático para de tentar, e você faz o Pix de ${brl(pix.total)} para ${pix.nome} à mão. Só o dono pode fazer isso.`}</p>
      {part && <TextField label="Total que voltou até agora, em reais" inputMode="decimal" placeholder="0,00" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} state={value && wrong ? "error" : "idle"} error={wrong}
        hint={value && !wrong ? `Ficam com a pessoa ${brl(whole - sum)}.` : pix.voltou > 0 ? `Já registrado: ${brl(pix.voltou)}. Some o que voltou agora.` : "Se voltar mais depois, some tudo aqui."} />}
      <TextField label={back ? "O que o banco informou" : "Motivo"} value={motivo} maxLength={300} onChange={(e) => setMotivo(e.target.value)} hint={`Pelo menos ${MIN} letras. Fica no registro.`} />
      {!back && <PasswordField label="Sua senha" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />}
      <Problem problem={problem} onRetry={send} />
      <Button full type="submit" status={status} disabled={!ready} className={ready ? "" : styles.off}>{back ? "Registrar devolução" : "Pagar à mão"}</Button>
      <Button full variant="secondary" onClick={onBack}>Voltar</Button>
    </form>
  );
}
export default function PixSheet({ pix, history, onPay, onOpen, onClose }) {
  const [ask, setAsk] = useState(""), [sure, setSure] = useState(false), { run, status, problem } = useAction();
  const stuck = isStuck(pix), waitsKey = pix.espera?.motivo === "chave", bruto = pix.items.reduce((t, i) => t + Math.round(i.pay * 100), 0) / 100;
  const past = [...history].sort((a, b) => b.pedidoEm.localeCompare(a.pedidoEm)), flags = flagsOf({ ...pix, alerta: null, emVerificacao: false, retido: 0 }); // a chave, a verificação e o retido têm o quadro deles
  const again = async (close) => { if (await run(() => act("resendPix", resendPix, pix.id))) { notify("O Pix voltou para a fila."); close(); } };
  const release = async (close) => { if (await run(() => act("releasePix", releasePix, pix.id, pix.alerta.trocadaEm))) { notify("Chave conferida. O Pix foi liberado."); close(); } };
  return (
    <Sheet title={ask === "devolvido" ? "Pix devolvido" : ask ? "Pagar à mão" : "Detalhes do Pix"} onClose={onClose}>{(close) => (ask ? <Ask kind={ask} pix={pix} onBack={() => setAsk("")} close={close} /> : (
      <>
        <div className={styles.person}><Avatar name={pix.nome} src={pix.foto} /><div><strong>{pix.nome}</strong><span>{typeName(pix)}</span></div></div>
        <div className={styles.total}><span className={isLate(pix) ? styles.late : ""}>{whenText(pix)}</span><strong>{brl(pix.total)}</strong></div>
        {flags.length > 0 && <ul className={styles.flags}>{flags.map(([text]) => <li key={text}>{text}</li>)}</ul>}
        {pix.alerta && pix.situacao === "enviando" && (
          <div className={styles.alert}><h3>{pix.alerta.texto}</h3><p>{pix.alerta.quem === "equipe" ? "A equipe trocou" : "A pessoa trocou"} {ago(pix.alerta.trocadaEm)}. A anterior era {pix.alerta.anterior}. Fale com a pessoa pelo contato do cadastro antes de pagar.</p>
            {waitsKey && <Checkbox checked={sure} onChange={setSure}>Conferi a chave com {pix.nome}</Checkbox>}</div>
        )}
        {(pix.emVerificacao || pix.retido > 0) && <div className={styles.about}>
          {pix.emVerificacao && <p><strong>Conta em verificação</strong>Tem um documento em análise. O que já foi trabalhado continua sendo da pessoa.</p>}
          {pix.retido > 0 && <p><strong>{brl(pix.retido)} retidos</strong>Esse valor está parado até a equipe decidir e não faz parte deste Pix.</p>}
        </div>}
        <Key pix={pix} />
        <Problem problem={problem} onRetry={() => (pix.situacao === "falhou" ? again(close) : release(close))} />
        <div className={styles.foot}>
          {pix.situacao === "enviando" && !stuck && <Button full onClick={onPay}>Marcar como feito</Button>}
          {waitsKey && <Button full status={status} disabled={!sure} className={sure ? "" : styles.off} onClick={() => release(close)}>Liberar o Pix</Button>}
          {stuck && <Button full variant={waitsKey ? "secondary" : "primary"} onClick={() => setAsk("assumir")}>Pagar à mão</Button>}
          {pix.situacao === "falhou" && <><Button full status={status} onClick={() => again(close)}>Mandar de novo</Button><p>Usa a chave que a pessoa tem agora. Se a chave está errada, peça para ela trocar antes.</p></>}
          {pix.situacao === "pago" && <Button full variant="secondary" onClick={() => setAsk("devolvido")}>O banco devolveu</Button>}
        </div>
        <section className={styles.part}><h3>De onde vem</h3>
          <ul className={styles.names}>{pix.items.map((i) => <li key={i.id}><span><strong>{i.place}</strong>{i.role}. {dayShort(i.date)}, {time(i)}, {spanText(i.hours)}</span><b>{brl(i.pay)}</b></li>)}</ul>
          <dl className={styles.math}><div><dt>{plural(pix.items.length, "missão", "missões")}</dt><dd>{brl(bruto)}</dd></div>{pix.fee > 0 && <div><dt>Taxa de antecipação</dt><dd>− {brl(pix.fee)}</dd></div>}{pix.voltou > 0 && <div><dt>{pix.taxaVoltou > 0 ? "Voltou do banco, com a taxa dessa parte" : "Voltou do banco"}</dt><dd>− {brl(pix.voltou + pix.taxaVoltou)}</dd></div>}<div><dt>{pix.voltou > 0 ? "Ficou com a pessoa" : "Valor do Pix"}</dt><dd>{brl(pix.total)}</dd></div></dl>
        </section>
        <section className={styles.part}><h3>Outros Pix desta pessoa</h3>
          {past.length ? <ul className={styles.names}>{past.slice(0, LAST).map((p) => <li key={p.id}><button type="button" onClick={() => onOpen(p.id)}><span><strong>{whenText(p)}</strong>{typeName(p)}</span><b>{brl(p.total)}</b></button></li>)}</ul> : <p className={styles.soft}>Este é o primeiro.</p>}
          {past.length > LAST && <p className={styles.soft}>Os {LAST} mais novos, de {past.length}.</p>}
        </section>
      </>
    ))}</Sheet>
  );
}
