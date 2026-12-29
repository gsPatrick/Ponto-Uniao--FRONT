"use client";
/** As perguntas do primeiro acesso, uma por vez. Todas são obrigatórias, menos os avisos: quem autoriza é o aparelho, e ele pode recusar. */
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Problem from "@/components/app/Problem/Problem";
import TextField from "@/components/molecules/TextField/TextField";
import PhotoSheet from "@/components/organisms/PhotoSheet/PhotoSheet";
import Segmented from "@/components/molecules/Segmented/Segmented";
import ShirtPhoto, { OWN } from "@/components/worker/ShirtPhoto/ShirtPhoto";
import ShirtPay, { sendsPix, usePix } from "@/components/worker/ShirtPay/ShirtPay";
import ShirtFields, { shirtLacks } from "@/components/worker/ShirtFields/ShirtFields";
import shell from "@/components/app/Terms/Terms.module.css";
import useAction from "@/hooks/useAction";
import useDemo from "@/hooks/useDemo";
import usePush from "@/hooks/usePush";
import useSettings from "@/hooks/useSettings";
import { notify } from "@/lib/notify";
import { isMobile, maskPhone } from "@/lib/validate";
import { mustSave } from "@/services/account";
import { needsShirt } from "@/lib/booking";
import { act } from "@/services/act";
import { useConfig } from "@/services/config";
import { orderShirt, sendShirtPhoto } from "@/services/profile";
import { useRules } from "@/services/rules";
import { saveUnit } from "@/services/company";
import { focusWrong, leftText } from "./focusWrong";
import { locked } from "./locked";
import { asksOf } from "./stops";
import { shirtTerms } from "@/lib/shirt";
import styles from "./Guide.module.css";

const TEXT = {
  foto: ["Coloque uma foto", "Ajuda a loja a reconhecer você na chegada."],
  apelido: ["Como quer ser chamado?", "É o nome que a loja vai ver."],
  contato: ["Quem avisamos em uma emergência?", "Só usamos se algo acontecer com você em uma missão."],
  camiseta: ["Você já tem a camiseta?", "Ela é obrigatória para trabalhar. Peça a sua ou, se já tem, envie uma foto usando."],
  logo: ["Coloque a logo da empresa", "Quem reserva reconhece a loja mais rápido."],
  sobre: ["Apresente a empresa", "Uma frase para quem nunca trabalhou aí."],
  chegada: ["Como a equipe entra?", "Quem reservar uma missão vê isto antes de sair de casa."],
  avisos: { autonomo: ["Quer receber avisos?", "Lembramos a hora de confirmar e de sair de casa."], empresa: ["Quer receber avisos?", "Avisamos chegadas, lugares vazios e horas para confirmar."] },
};
const PUSH = { bloqueado: "O aparelho bloqueou os avisos. Dá para liberar em Configurações.", brave: "O Brave está segurando os avisos. Veja como liberar em Configurações.", falhou: "Não deu para ligar agora. Tente de novo em Configurações.", "desligado-geral": "Os avisos no aparelho estão fora do ar. O sino e o e-mail continuam." };

export default function Setup({ area, onDone }) {
  const [settings, , store] = useSettings(), data = useDemo(), push = usePush(area), { values } = useRules(), shirt = needsShirt(values);
  const [asks, setAsks] = useState(null), [at, setAt] = useState(0);
  const ref = useRef(null), title = useRef(null), known = push.state !== null;
  // A lista fecha uma vez: responder a uma pergunta não pode mudar o número das outras.
  useEffect(() => { if (known && !asks) setAsks(asksOf(area, settings, { name: data.worker?.name, push: push.state, shirt })); }, [known, asks, area, settings, data, push.state, shirt]);
  const none = asks?.length === 0, open = asks?.length > 0;
  useEffect(() => { if (none) onDone(); }, [none]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open) return; const el = ref.current; if (!el.open) el.showModal(); return () => el.close(); }, [open]);
  useEffect(() => { title.current?.focus(); }, [at, open]);
  if (!open) return null;
  const id = asks[at], [ask, why] = Array.isArray(TEXT[id]) ? TEXT[id] : TEXT[id][area];
  const next = () => (at + 1 < asks.length ? setAt(at + 1) : onDone());
  const Step = id === "avisos" ? Alerts : id === "camiseta" ? Shirt : ["foto", "logo"].includes(id) ? Photo : Words;
  return (
    <dialog ref={ref} className={shell.root} aria-labelledby="guia-pergunta" {...locked}>
      <div className={shell.body}>
        <header className={shell.head}>
          <BrandMark key={at} state="join" />
          <div>
            <h2>Sua conta está pronta</h2>
            <p>{asks.length > 1 ? "Complete o que falta para começar. Dá para mudar depois, em Configurações." : "Só mais uma coisa para começar."}</p>
            {asks.length > 1 && <ol className={styles.bar} aria-label={`Pergunta ${at + 1} de ${asks.length}`}>{asks.map((a, i) => <li key={a} className={i <= at ? styles.past : ""} />)}</ol>}
          </div>
        </header>
        <Step key={id} id={id} settings={settings} store={store} push={push} onNext={next}>
          <div className={styles.ask}><h3 ref={title} id="guia-pergunta" tabIndex={-1}>{ask}</h3><p>{why}{id === "camiseta" && ` ${shirtTerms(values)}`}</p></div>
        </Step>
      </div>
    </dialog>
  );
}

/** A pergunta em cima e os botões embaixo, sempre à vista. Só com onNext dá para passar. */
function Frame({ children, action, status, onAction, onNext, problem }) {
  return (
    <form className={shell.side} noValidate onSubmit={(e) => { e.preventDefault(); onAction(); }}>
      <div className={shell.main}>{children}<Problem problem={problem} onRetry={onAction} /></div>
      <div className={`${shell.acts} ${onNext ? "" : styles.must}`}>
        <Button full type="submit" status={status}>{action}</Button>
        {onNext && <Button full variant="quiet" onClick={onNext}>Agora não</Button>}
      </div>
    </form>
  );
}
function Photo({ id, settings, store, onNext, children }) {
  const [sheet, setSheet] = useState(false), logo = id === "logo";
  const { foto } = settings;
  return (
    <>
      <Frame action={foto ? "Continuar" : logo ? "Escolher logo" : "Escolher foto"} onAction={() => (foto ? onNext() : setSheet(true))}>
        {children}
        <button type="button" className={styles.face} aria-label={foto ? "Trocar a imagem" : "Escolher a imagem"} onClick={() => setSheet(true)}>
          {foto ? <Avatar name={settings.apelido || settings.nome || ""} src={foto} /> : <Icon name="camera" size={44} />}
        </button>
      </Frame>
      {sheet && <PhotoSheet logo={logo} onClose={() => setSheet(false)} onSave={({ photo, crop, image }) => act("saveProfile", () => mustSave(store.save({ foto: image, fotoBase: photo, fotoCorte: crop })))} />}
    </>
  );
}
const first = (name = "") => name.trim().split(/\s+/)[0];
/** Cada pergunta de escrever: os campos, a conferência e o que salva. */
const WORDS = {
  apelido: { start: (s) => ({ apelido: first(s.apelido) }), fields: [["apelido", "Nome ou apelido", { maxLength: 30, autoComplete: "nickname" }]], check: (d) => ({ apelido: d.apelido.trim().length < 2 && "Escreva pelo menos 2 letras." }) },
  contato: { start: (s) => ({ contatoNome: s.contatoNome || "", contatoTelefone: "" }), fields: [["contatoNome", "Nome", { maxLength: 50, autoComplete: "off" }], ["contatoTelefone", "Celular dessa pessoa", { maxLength: 15, inputMode: "tel", autoComplete: "off", format: maskPhone }]],
    check: (d) => ({ contatoNome: d.contatoNome.trim().length < 2 && "De quem é este telefone?", contatoTelefone: !isMobile(d.contatoTelefone) && "Digite o DDD e o número." }) },
  sobre: { start: () => ({ sobre: "" }), fields: [["sobre", "Sobre a empresa", { maxLength: 160, placeholder: "Mercado de bairro, com equipe pequena" }]], check: (d) => ({ sobre: d.sobre.trim().length < 10 && "Escreva pelo menos 10 letras." }) },
  chegada: { start: () => ({ chegada: "" }), fields: [["chegada", "Como chegar", { maxLength: 140, placeholder: "Entrada de serviço, pela lateral" }]], check: (d) => ({ chegada: d.chegada.trim().length < 2 && "Diga por onde entrar." }) },
};
function Words({ id, settings, store, onNext, children }) {
  const { start, fields, check } = WORDS[id], [d, setD] = useState(() => start(settings)), [tried, setTried] = useState(false), { run, status, problem } = useAction(), me = useRef(null);
  const wrong = check(d), count = Object.values(wrong).filter(Boolean).length, unit = id === "chegada" && settings.unidades.find((u) => !u.chegada?.trim());
  const send = async () => {
    setTried(true);
    const see = () => focusWrong(me.current?.closest("dialog"));
    if (count) return see();
    const clean = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v.trim()]));
    if (await run(() => (unit ? act("saveUnit", saveUnit, { ...unit, ...clean }) : act("saveProfile", () => mustSave(store.save(clean)))))) {
      // Cada unidade tem a própria entrada: a pergunta só acaba na última.
      if (unit && settings.unidades.some((u) => u.id !== unit.id && !u.chegada?.trim())) { setD(start(settings)); setTried(false); } else onNext();
    } else see();
  };
  return (
    <Frame action="Salvar" status={status} problem={problem} onAction={send}>
      {children}
      {unit && settings.unidades.length > 1 && <p className={styles.unit}><Icon name="pin" size={20} />{unit.nome}</p>}
      <div ref={me} className={styles.fields}>{fields.map(([k, label, { format = (v) => v, ...rest }]) => <TextField key={k} label={label} value={d[k]} onChange={(e) => setD({ ...d, [k]: format(e.target.value) })} state={tried && wrong[k] ? "error" : "idle"} error={wrong[k] || ""} {...rest} />)}</div>
      {tried && count > 0 && <p className={styles.left} role="alert">{leftText(count)}</p>}
    </Frame>
  );
}
/** O pedido já chega para a equipe em Camisetas. */
function Shirt({ settings, onNext, children }) {
  const pix = usePix();
  const { modos } = useConfig().camiseta, [value, setValue] = useState({ size: "", way: modos[0].id }), [tried, setTried] = useState(false), [mine, setMine] = useState("pedir"), [photo, setPhoto] = useState(null), { run, status, problem } = useAction();
  const { size, home } = shirtLacks(value, settings.endereco), own = mine === "tenho", { total } = pix.cost(value.way);
  const send = async () => { setTried(true); if (own) { if (photo && await run(() => act("sendShirtPhoto", sendShirtPhoto, photo))) onNext(); return; } if (!size && !home && (!total || pix.file) && await run(() => act("orderShirt", orderShirt, value.size, value.way, sendsPix(pix, value.way)))) onNext(); };
  return <Frame action={own ? "Enviar foto" : total ? "Já paguei, pedir camiseta" : "Pedir camiseta"} status={status} problem={problem} onAction={send} onNext={total && !own ? onNext : undefined}>{children}<div className={styles.fields}><Segmented label="Você já tem a camiseta?" options={OWN} value={mine} onChange={(v) => { setMine(v); setTried(false); }} />{own ? <ShirtPhoto value={photo} onChange={setPhoto} tried={tried} /> : <ShirtFields value={value} onChange={setValue} address={settings.endereco} tried={tried} link={false} />}{!own && <ShirtPay pix={pix} way={value.way} tried={tried} />}</div></Frame>;
}
function Alerts({ push, onNext, children }) {
  const yes = async () => { const r = await push.turnOn(); if (PUSH[r]) notify(PUSH[r]); if (r !== "perguntar") onNext(); };
  return <Frame action="Ligar avisos" status={push.busy ? "loading" : "idle"} onAction={yes} onNext={() => { push.later(); onNext(); }}>{children}<span className={styles.bell} aria-hidden="true"><Icon name="bell" size={44} /></span></Frame>;
}
