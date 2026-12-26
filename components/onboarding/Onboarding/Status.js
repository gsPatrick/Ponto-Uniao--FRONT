"use client";
/** Depois de enviar: a espera, o pedido de correção, a recusa e a aprovação. */
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import FilePick from "@/components/molecules/FilePick/FilePick";
import PhotoPick from "@/components/molecules/PhotoPick/PhotoPick";
import { LIVE } from "@/lib/api";
import { paperOf } from "@/lib/docs";
import styles from "./Status.module.css";

const ASK = "Veja o que precisa mudar e envie de novo.";
const Demo = ({ children }) => !LIVE && <div className={styles.demo}><p>Demonstração: ninguém analisa de verdade ainda. Escolha o resultado para ver cada tela.</p><div>{children}</div></div>;
const Check = ({ done, children }) => <li><BrandMark state={done ? "join" : "loading"} /><span>{children}<em>{done ? "Pronto" : "Em análise"}</em></span></li>;
const Leave = ({ onClick }) => <button type="button" className={styles.leave} onClick={onClick}>Sair da conta</button>;
/** "24/12, às 14h05" */
const moment = (iso) => { const t = new Date(iso); return `${t.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}, às ${t.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h")}`; };

export function Analise({ d, save, flow, leave }) {
  const { checks, fixes, fixAsk, fixText, many } = flow.review;
  const items = d.itens.length ? d.itens.map((i) => [i.nome, i.pronto]) : checks;
  const ask = (corrigir, motivo, motivos = {}) => save({ status: "corrigir", corrigir, motivo, motivos, revisto: {}, decididoEm: new Date().toISOString() });
  return (
    <>
      <p className={styles.text}>Agora a equipe confere seus dados. Quando terminar, a resposta aparece aqui e chega no seu e-mail.</p>
      <ul className={styles.checks}>
        {items.map(([name, done]) => <Check key={name} done={done}>{name}</Check>)}
      </ul>
      {d.enviadoEm && <p className={styles.when}>Enviado em {moment(d.enviadoEm)}.</p>}
      <Demo>
        <Button onClick={() => save({ status: "aprovado" })}>Aprovar</Button>
        <Button variant="secondary" onClick={() => ask([fixes], fixText)}>{fixAsk}</Button>
        <Button variant="secondary" onClick={() => ask(Object.keys(many), ASK, many)}>Pedir várias correções</Button>
        <Button variant="secondary" onClick={() => save({ status: "recusado", motivo: "" })}>Recusar</Button>
      </Demo>
      <Leave onClick={leave} />
    </>
  );
}

/** Cada item pedido, com o motivo dele: um arquivo para trocar ou uma etapa para rever. */
export function Corrigir({ d, flow, fixes, pick, tried, go }) {
  return (
    <>
      <p className={styles.text}>{d.motivo || (fixes.length === 1 && fixes[0].id === flow.review.fixes ? flow.review.fixText : ASK)}</p>
      <div className={fixes.length > 1 ? styles.fixes : styles.one}>
        {fixes.map(({ id, step, ready }) => {
          const why = d.motivos[id];
          if (step) return (
            <section key={id} className={styles.step} data-falta={(tried && !ready) || undefined} tabIndex={tried && !ready ? -1 : undefined}>
              <h2>{step.name}</h2>
              <p className={tried && !ready ? styles.bad : ""}>{ready ? "Pronto para enviar." : why || "Confira o que você escreveu nesta etapa."}</p>
              <Button variant="secondary" onClick={() => go(id)}>{ready ? "Ver de novo" : "Corrigir"}</Button>
            </section>
          );
          const { photo, ...look } = flow.review.files[id] || paperOf(flow.area.slice(1), d, id);
          const Pick = photo ? PhotoPick : FilePick;
          return <section key={id} className={styles.file}>{why && <p>{why}</p>}<Pick {...look} {...pick(id)} /></section>;
        })}
      </div>
    </>
  );
}

export function Recusado({ d, save, redo, flow, onReview, reviewing, leave, trap }) {
  return (
    <>
      <p className={styles.text}>{d.motivo || flow.review.refused}</p>
      <div className={styles.ways}>
        <section><h2>Foi engano?</h2><p>{flow.review.redo}</p><Button onClick={redo}>Corrigir cadastro</Button></section>
        <section><h2>Não concorda?</h2>
          <p>{d.revisao ? "Pedido registrado. Uma pessoa da equipe vai olhar o seu caso." : "Peça para uma pessoa da equipe olhar de novo."}</p>
          <Button variant="secondary" status={reviewing} onClick={() => onReview(!d.revisao)}>{d.revisao ? "Retirar pedido" : "Pedir revisão"}</Button></section>
      </div>
      {trap}
      <Demo><Button variant="secondary" onClick={() => save({ status: "analise", revisao: false })}>Voltar para a análise</Button></Demo>
      <Leave onClick={leave} />
    </>
  );
}
