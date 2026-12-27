"use client";
/** Pagamento automático, passo a passo. Nada liga antes de todos os passos, e só o dono salva, com a senha. */
import { useState } from "react";
import Link from "next/link";
import { LIVE } from "@/lib/api";
import BrandIcon from "@/components/atoms/BrandIcon/BrandIcon";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Problem from "@/components/app/Problem/Problem";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { Amount, Card, Decide, SaveBar, Setting, Toggle } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useAction from "@/hooks/useAction";
import useRuleDraft from "@/hooks/useRuleDraft";
import { act } from "@/services/act";
import { askNotices, FAILS, missing, OPINIONS, REFUSED, saveCertificate, saveGateway, saveOpinion, saveShareKey, testGateway, testOk, turnOffGateway, useGateway, useThisGateway } from "@/services/admin/gateway";
import { iOwn, useOwners } from "@/services/admin/owners";
import { jot } from "@/services/admin/store";
import { Locked } from "./Fees";
import { OnlyOwner } from "./Owners";
import RuleCards from "./RuleCards";
import styles from "./System.module.css";

const day = (d) => new Date(d).toLocaleDateString("pt-BR"), DEMO = LIVE ? "" : "Demonstração: não use dados de verdade. Nada é enviado para a Efí.";
const FIELDS = [["clientId", "Client ID", "No site da Efí, em API, na sua aplicação."], ["clientSecret", "Client Secret", "Fica ao lado do Client ID. Depois de salvar, não aparece mais."], ["chavePix", "Chave Pix da conta Efí", "A que vai receber das empresas."]], SHARE = ["chaveComissao", "Chave Pix da sua comissão", "Para onde vai a parte do Ponto União. Dá para pôr depois, mas sem ela o automático não liga."];
const log = (acao, nome) => jot("gateway", `gateway.${acao}`, [{ id: acao, nome }]);

function Data({ onClose, now }) {
  const [v, set] = useState({ clientId: "", clientSecret: "", chavePix: "", chaveComissao: "", reserva: now?.reserva ?? 50 }), ready = FIELDS.every(([k]) => v[k].trim().length >= 4);
  return <Sheet title="Dados da Efí" onClose={onClose}>{(close) => (
    <Decide password ready={ready} action="Salvar" done="Dados salvos." onBack={close} onDone={close} after={["Os dados ficam protegidos, e a tela mostra só o final.", "Depois é preciso testar a conexão.", "Nada liga sozinho."]} onRun={async ({ senha }) => { await act("saveGateway", saveGateway, { ...v, senha }); log("credenciais", "Efí"); }}>
      {DEMO && <p className={styles.say}>{DEMO} Para ver um teste que falha, termine o Client ID com “{FAILS}”.</p>}
      {[...FIELDS, ...(LIVE ? [SHARE] : [])].map(([k, name, hint]) => <TextField key={k} label={name} hint={hint} value={v[k]} type={k === "clientSecret" ? "password" : "text"} autoComplete="off" spellCheck={false} maxLength={200} onChange={(e) => set({ ...v, [k]: e.target.value })} />)}
      <Setting name="Reserva na conta" text="Quanto deixar sempre na Efí, para tarifas e devoluções."><Amount label="Reserva na conta" value={v.reserva} unit="R$" min={0} max={100000} step={10} onChange={(reserva) => set({ ...v, reserva })} /></Setting>
    </Decide>
  )}</Sheet>;
}
function Certificate({ onClose }) {
  const [nome, setNome] = useState(""), [arquivo, setFile] = useState(null), [doArquivo, setDoArquivo] = useState("");
  return <Sheet title="Certificado" onClose={onClose}>{(close) => (
    <Decide password ready={!!nome} action="Enviar" done="Certificado salvo." onBack={close} onDone={close} after={["Você recebe um aviso antes de ele vencer.", "Depois é preciso testar a conexão."]} onRun={async ({ senha }) => { await act("saveCertificate", saveCertificate, { nome, arquivo, senha, senhaCertificado: doArquivo }); log("certificado", "Efí"); }}>
      <p className={styles.say}>É um arquivo que a Efí cria para você. Ele termina em .p12. {DEMO}</p>
      <label className={styles.link}><Icon name="doc" size={20} />{nome || "Escolher o arquivo"}<input type="file" accept=".p12" className="sr-only" onChange={(e) => { setNome(e.target.files[0]?.name ?? ""); setFile(e.target.files[0] ?? null); }} /></label>
      <PasswordField label="Senha do arquivo, se tiver" autoComplete="off" value={doArquivo} onChange={(e) => setDoArquivo(e.target.value)} />
    </Decide>
  )}</Sheet>;
}
function Opinion({ item: [id, name, ask], onClose }) {
  const [nota, setNota] = useState(""), short = nota.trim().length < 10;
  return <Sheet title={`Resposta: ${name}`} onClose={onClose}>{(close) => (
    <Decide password other={false} ready={!LIVE || !short} ask={ask} reasons={[["sim", "Sim"], ["nao", "Ainda não"]]} action="Salvar" done="Resposta salva." onBack={close} onDone={close} after={["Fica no histórico, com o dia e o seu nome.", "Sem os três “sim”, o automático não liga."]} onRun={async ({ id: r, senha }) => { await act("saveOpinion", saveOpinion, { quem: id, ok: r === "sim", nota, senha }); log("parecer", `${name}: ${r === "sim" ? "sim" : "ainda não"}`); }}>
      {LIVE && <TextField label="O que foi respondido" value={nota} maxLength={1000} onChange={(e) => setNota(e.target.value)} hint={short ? "Pelo menos 10 letras. Escreva como a pessoa respondeu." : "Fica no registro."} />}
    </Decide>
  )}</Sheet>;
}
/** Só com a API. Trocar por outra conta pede um segundo toque: a API recusa o primeiro e diz por quê. */
function Use({ onClose }) {
  const [other, setOther] = useState(false);
  const save = async ({ senha }) => { try { await act("useThisGateway", useThisGateway, { senha, outraConta: other }); } catch (e) { if (e.code === "outra-conta") setOther(true); throw e; } };
  return <Sheet title="Começar a usar estes dados" onClose={onClose}>{(close) => (
    <Decide password action={other ? "É outra conta, continuar" : "Começar a usar"} done="Dados em uso." onBack={close} onDone={close} after={["A Efí passa a conversar com o sistema por estes dados.", "O pagamento automático continua desligado.", "Todos os donos recebem um e-mail."]} onRun={save} />
  )}</Sheet>;
}
function Notices({ onClose }) {
  return <Sheet title="Pedir os avisos da Efí" onClose={onClose}>{(close) => (
    <Decide password action="Pedir de novo" done="Pedido enviado à Efí." onBack={close} onDone={close} after={["A Efí passa a avisar o sistema quando um Pix entra ou sai."]} onRun={({ senha }) => act("askNotices", askNotices, { senha })} />
  )}</Sheet>;
}
function ShareKey({ onClose }) {
  const [key, setKey] = useState("");
  return <Sheet title="Chave da sua comissão" onClose={onClose}>{(close) => (
    <Decide password ready={key.trim().length >= 4} action="Salvar" done="Chave salva." onBack={close} onDone={close} after={["A parte do Ponto União vai para esta chave, uma vez por semana.", "Depois é preciso testar a conexão de novo."]} onRun={async ({ senha }) => { await act("saveShareKey", saveShareKey, { chaveComissao: key, senha }); log("credenciais", "Efí"); }}>
      <TextField label={SHARE[1]} hint="De outra conta sua. Os outros dados continuam como estão." value={key} autoComplete="off" spellCheck={false} maxLength={100} onChange={(e) => setKey(e.target.value)} />
    </Decide>
  )}</Sheet>;
}
const OFF = [["troquei", "Vou usar outra conta"], ["vazou", "Alguém viu os dados"], ["parar", "Não vou mais usar a Efí"]];
/** Não tem volta. Com dinheiro no meio, a API recusa o primeiro toque e diz o que para. */
function TurnOff({ onClose }) {
  const [sure, setSure] = useState(false);
  const run = async ({ text, senha }) => { try { await act("turnOffGateway", turnOffGateway, { motivo: text, senha, mesmoAssim: sure }); } catch (e) { if (e.code === "em-uso") setSure(true); throw e; } log("desligar", "Efí"); };
  return <Sheet title="Desligar a conta Efí" onClose={onClose}>{(close) => (
    <Decide password ask="Por que desligar?" reasons={OFF} action={sure ? "Desligar mesmo assim" : "Apagar os dados e desligar"} done="Conta Efí desligada." onBack={close} onDone={close} onRun={run}
      after={["Os dados e o certificado são apagados daqui na hora. Não tem volta.", "O valor de cada pessoa e de cada empresa continua guardado.", "Se alguém viu os dados, apague também a aplicação no site da Efí: só isso impede o uso.", "Todos os donos recebem um e-mail."]} />
  )}</Sheet>;
}
export default function Auto() {
  return iOwn(useOwners()) ? <Steps /> : <div className={kit.topic}><OnlyOwner /></div>;
}
function Steps() {
  const g = useGateway(), draft = useRuleDraft("automatico"), [open, setOpen] = useState(null), { run, status, problem } = useAction(), on = draft.value("MONEY_MODE") === "automatico", live = draft.saved.MONEY_MODE === "automatico", left = missing(g), tested = testOk(g), item = OPINIONS.find(([id]) => id === open);
  const test = () => run(async () => { const ok = await act("testGateway", testGateway); log("teste", ok ? "Efí: funcionou" : "Efí: não funcionou"); });
  const step = (n, ok, title, children) => <li key={n}><span className={`${styles.num} ${ok ? styles.ok : ""}`}>{ok ? <><Icon name="check" size={20} /><span className="sr-only">Feito</span></> : n}</span><div><h4>{title}</h4>{children}</div></li>;
  const mode = (
    <>
      <div className={styles.brand}><BrandIcon name="efi" size={52} /><div><strong>Efí</strong><p className={styles.say}>{live ? "Ligado: a Efí recebe das empresas e faz os Pix sozinha." : "Desligado: você confere cada recarga e faz cada Pix."}</p><Link className={styles.link} href="/admin/efi">Ver a conta Efí</Link></div></div>
      <ol className={styles.steps}>
        {step(1, !!g.dados, "Dados da conta", <><p>{g.dados ? `Client ID ${g.dados.clientId}, chave Pix ${g.dados.chavePix}.` : "Você copia três dados do site da Efí."}</p>{g.dados && <div className={styles.reply}><span>{g.dados.chaveComissao ? <><strong>Comissão</strong>: vai para {g.dados.chaveComissao}</> : <><strong>Comissão</strong>: falta a chave</>}</span><button type="button" className={styles.link} onClick={() => setOpen("comissao")}>{g.dados.chaveComissao ? "Trocar a chave" : "Pôr a chave"}</button></div>}<Button variant="secondary" onClick={() => setOpen("dados")}>{g.dados ? "Trocar os dados" : "Preencher"}</Button></>)}
        {step(2, !!g.certificado, "Certificado", <><p>{g.certificado ? `${g.certificado.nome}, vale até ${day(g.certificado.ate)}.` : "O arquivo que prova que a conta é sua."}</p><Button variant="secondary" onClick={() => setOpen("certificado")}>{g.certificado ? "Trocar o arquivo" : "Enviar arquivo"}</Button></>)}
        {step(3, tested, "Testar a conexão", <><p>{tested ? `Funcionou em ${day(g.teste.em)}.` : g.teste?.ok === false ? g.teste.texto || REFUSED : g.teste ? "O teste venceu. Faça de novo." : "Confere se a Efí aceita os dados. Nenhum dinheiro sai."}</p>{g.aoTestar && !tested && <p>{g.aoTestar}</p>}<Button variant="secondary" status={status} disabled={!g.dados || !g.certificado} className={g.dados && g.certificado ? "" : kit.stop} onClick={test}>Testar agora</Button><Problem problem={problem} onRetry={test} />{LIVE && tested && !g.conta?.vale && <button type="button" className={styles.link} onClick={() => setOpen("usar")}>Começar a usar estes dados</button>}{LIVE && g.conta?.vale && g.falta.some((f) => f.id === "avisos") && <button type="button" className={styles.link} onClick={() => setOpen("avisos")}>Pedir os avisos da Efí de novo</button>}</>)}
        {step(4, OPINIONS.every(([id]) => g.pareceres[id]?.ok), "Ter os três “sim”", <><p>Antes de mexer com dinheiro de verdade.</p><p><strong>Peça também à Efí para aumentar o limite de envio.</strong> Conta nova envia muito pouco por dia, e os Pix das pessoas ficariam parados.</p>{OPINIONS.map(([id, name]) => <div key={id} className={styles.reply}><span><strong>{name}</strong>{g.pareceres[id] ? `: ${g.pareceres[id].ok ? "sim" : "ainda não"}, em ${day(g.pareceres[id].em)}` : ": sem resposta"}</span><button type="button" className={styles.link} aria-label={`Registrar a resposta: ${name}`} onClick={() => setOpen(id)}>Registrar</button></div>)}</>)}
        {step(5, live, "Ligar", left.length && !live ? <><p>Ainda falta:</p><ul className={styles.left}>{left.map((t) => <li key={t}>{t}</li>)}</ul></> : <div className={styles.reply}><p>{on ? "O que já começou no manual termina no manual." : "O que já começou na Efí termina na Efí."}</p><Toggle label="Pagamento automático" value={on} onChange={(v) => draft.set("MONEY_MODE", v ? "automatico" : "manual")} /></div>)}
      </ol>
    </>
  );
  return (
    <div className={kit.topic}>
      <RuleCards topic="automatico" draft={draft} own={{ MONEY_MODE: mode, GATEWAY_FEE_BY: <Locked name="Quem paga a tarifa da Efí" value="O Ponto União" text="Passar para a empresa só pode ser ligado depois da resposta do advogado. Quem trabalha nunca paga." /> }} />
      {g.dados && <Card title="Desligar a conta Efí" text="Para trocar de conta ou se alguém viu os dados. Apaga tudo o que foi preenchido aqui."><button type="button" className={styles.link} onClick={() => setOpen("desligar")}>Apagar os dados e desligar</button></Card>}
      <SaveBar {...draft.bar} problem={draft.bar.problem || (on && !live && left.length ? "Termine os passos antes de ligar." : "")} />
      {open === "dados" && <Data now={g.dados} onClose={() => setOpen(null)} />}{open === "certificado" && <Certificate onClose={() => setOpen(null)} />}{open === "comissao" && <ShareKey onClose={() => setOpen(null)} />}{open === "desligar" && <TurnOff onClose={() => setOpen(null)} />}{open === "usar" && <Use onClose={() => setOpen(null)} />}{open === "avisos" && <Notices onClose={() => setOpen(null)} />}{item && <Opinion item={item} onClose={() => setOpen(null)} />}
    </div>
  );
}
