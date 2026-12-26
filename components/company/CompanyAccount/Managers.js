"use client";
/** Gestores: quem acessa a conta, com qual papel e em qual unidade. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Select from "@/components/atoms/Select/Select";
import Chips from "@/components/molecules/Chips/Chips";
import Paged from "@/components/molecules/Paged/Paged";
import Search, { has } from "@/components/molecules/Search/Search";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import { Empty } from "@/components/app/Page/Page";
import Problem from "@/components/app/Problem/Problem";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import useAction from "@/hooks/useAction";
import { askText } from "@/components/company/NoAccess/NoAccess";
import { LIVE } from "@/lib/api";
import { ACCESS as ROLES, GIVE, actor, can } from "@/lib/company";
import { notify } from "@/lib/notify";
import { isEmail } from "@/lib/validate";
import { act } from "@/services/act";
import { inviteManager, removeManager, resendInvite, saveManager } from "@/services/company";
import LeaveSheet from "@/components/company/Leave/Leave";
import InviteLink from "./InviteLink";
import UsingAs from "./UsingAs";
import styles from "./Panels.module.css";

const PAGE = 11; // com o cartão de convidar, fecha a grade
const MANY = 6; // a partir daqui aparece a busca
const BLANK = { id: "", nome: "", email: "", papel: "gerente", unidade: "" };

const late = (g) => g.convite && g.conviteVenceEm && new Date(g.conviteVenceEm) < new Date();

/** last: é o único Responsável, então não pode ser removido nem mudar de papel. self: é quem está usando a conta. */
function ManagerSheet({ who, last, self, units, taken, onLeave, onClose }) {
  const { run, status, problem, clear } = useAction();
  const [senha, setSenha] = useState("");
  const [warned, setWarned] = useState(false); // já leu que vai perder o próprio acesso
  const [d, setD] = useState(who);
  const [tried, setTried] = useState(false);
  const [sure, setSure] = useState(false);
  const [made, setMade] = useState(null);
  const places = [["", "Todas"], ...units.map((u) => [u.id, u.nome])];
  const owner = d.papel === "dono";
  // Só quem já entrou pode virar Responsável.
  const roles = who.id && !who.convite ? ["dono", ...GIVE] : GIVE;
  const put = (k) => (v) => { clear(); setWarned(false); setD((x) => ({ ...x, [k]: v })); };
  const entered = who.id && !who.convite; // quem já entrou é dono do próprio e-mail
  const loses = self && who.papel === "dono" && !owner;
  // Recusas que são de um campo aparecem nele.
  const wrong = problem?.code === "senha-incorreta";
  const again = problem?.code === "email-repetido";
  const mail = d.email.trim();
  const same = taken.includes(mail.toLowerCase());
  const okName = d.nome.trim().length > 2;
  const okMail = isEmail(mail) && !same;
  if (made) return (
    <Sheet key="convite" title="Convite pronto" onClose={onClose}>
      <p>{made.nome} vai entrar como {ROLES[made.papel][0]}.{who.id && " O endereço anterior não vale mais."}</p>
      <InviteLink id={made.id} until={made.conviteVenceEm} />
      {!LIVE && <p className={styles.note}>Demonstração: nenhum e-mail é enviado. O convite só abre neste navegador.</p>}
    </Sheet>
  );
  return (
    <Sheet title={who.id ? "Editar gestor" : "Convidar gestor"} onClose={onClose}>
      {(close) => (
        <form className={styles.form} noValidate onSubmit={async (e) => {
          e.preventDefault();
          setTried(true);
          if (!okName || !okMail) return;
          if (loses && !warned) return setWarned(true);
          let saved;
          const next = { ...d, nome: d.nome.trim(), email: mail, unidade: owner ? "" : d.unidade };
          if (!(await run(async () => { saved = await (who.id ? act("saveManager", saveManager, next) : act("inviteManager", inviteManager, next)); }))) return;
          notify(who.id && !saved.novo ? "Gestor salvo." : "Convite criado.");
          if (who.id && !saved.novo) close(); else setMade(saved);
        }}>
          {who.convite && <><strong>{late(who) ? "Convite vencido" : "Convite pendente"}</strong><InviteLink id={who.id} until={who.conviteVenceEm} status={status} onResend={async () => { let next; if (await run(async () => { next = await act("resendInvite", resendInvite, who.id); })) setMade(next); }} /></>}
          <TextField tight label="Nome" value={d.nome} onChange={(e) => put("nome")(e.target.value)} maxLength={50} autoComplete="off" state={tried && !okName ? "error" : "idle"} error="Escreva o nome." />
          {entered ? <p className={styles.fixed}><strong>E-mail</strong>{who.email}<span>Só a própria pessoa muda, em Configurações.</span></p> : <TextField tight label="E-mail" type="email" value={d.email} onChange={(e) => put("email")(e.target.value)} maxLength={80} autoComplete="off" state={again || (tried && !okMail) ? "error" : "idle"} error={same || again ? "Este e-mail já tem acesso." : "Falta algo no e-mail. Exemplo: nome@empresa.com"} />}
          {!last && <div className={styles.pick}><strong>Papel</strong><Chips label="Papel" options={roles.map((k) => [k, ROLES[k][0]])} value={d.papel} onChange={put("papel")} /></div>}
          <p className={styles.note}>{ROLES[d.papel][1]}{last && " É a única pessoa com este papel, então não dá para remover nem trocar. Antes, torne outro gestor Responsável."}</p>
          {!owner && units.length > 1 && <div className={styles.pick}><strong>Unidade</strong>{units.length > MANY ? <Select label="Unidade" options={places} value={d.unidade} onChange={put("unidade")} /> : <Chips label="Unidade" options={places} value={d.unidade} onChange={put("unidade")} />}</div>}
          {loses && warned && <p className={styles.warn} role="alert">Você deixa de ser Responsável e não consegue desfazer sozinho. Para continuar, toque em Mudar meu papel.</p>}
          <Problem problem={wrong || again ? null : problem} onRefresh={close} />
          <Button full type="submit" status={sure ? "idle" : status}>{loses && warned ? "Mudar meu papel" : who.id ? "Salvar" : "Criar convite"}</Button>
          {sure && entered && <>
            <p className={styles.warn} role="alert">{`${d.nome.trim() || "A pessoa"} perde o acesso agora, em todos os aparelhos.`}</p>
            <PasswordField label="Sua senha" name="password" autoComplete="current-password" value={senha} state={wrong || (sure === "faltou" && !senha) ? "error" : "idle"} error={wrong ? problem.text : "Digite a sua senha."} onChange={(e) => { setSenha(e.target.value); clear(); }} />
          </>}
          {self && <button type="button" className={styles.remove} onClick={onLeave}>Deixar a empresa</button>}
          {who.id && !last && !self && <button type="button" className={styles.remove} onClick={async () => { if (!sure) return setSure(true); if (entered && !senha) return setSure("faltou"); if (!(await run(() => act("removeManager", removeManager, who.id, who.convite, senha)))) return; notify(who.convite ? "Convite cancelado." : "Acesso removido."); close(); }}>{who.convite ? (sure ? "Confirmar cancelamento" : "Cancelar convite") : sure ? "Confirmar remoção" : "Remover acesso"}</button>}
        </form>
      )}
    </Sheet>
  );
}

/** O que cada papel pode fazer. A resposta vem de can(), a mesma regra que as telas seguem. */
const WHAT = [
  ["Publicar missões", "publicar"], ["Cuidar da equipe e cancelar missões", "missoes"], ["Confirmar horas", "horas"], ["Avaliar pessoas", "avaliar"],
  ["Cuidar do saldo e dos gastos", "dinheiro"], ["Editar empresa e unidades", "conta"], ["Cuidar de gestores e bloqueios", "pessoas"],
];
const PAPERS = Object.keys(ROLES);
const allows = (papel, what) => can({ quem: papel, gestores: [{ id: papel, papel }] }, what);

export default function Managers({ settings }) {
  const { gestores, unidades } = settings;
  const mine = can(settings, "pessoas");
  const [edit, setEdit] = useState(null);
  const [query, setQuery] = useState("");
  const [leaving, setLeaving] = useState(false);
  const owners = gestores.filter((g) => g.papel === "dono" && !g.convite);
  const only = (g) => owners.length === 1 && owners[0].id === g.id;
  const place = (g) => unidades.find((u) => u.id === g.unidade)?.nome || "Todas as unidades";
  const found = gestores.filter((g) => has(`${g.nome} ${g.email} ${place(g)}`, query));
  return (
    <>
      <UsingAs />
      {gestores.length > MANY && <Search label="Buscar gestor" value={query} onChange={setQuery} />}
      <Paged items={found} size={PAGE} label="Páginas de gestores" reset={query}>{(part) => <ul className={styles.cards}>
        {part.map((g) => {
          const Tag = mine ? "button" : "div";
          return <li key={g.id}><Tag {...(mine && { type: "button", onClick: () => setEdit(g) })} className={styles.person}>
            <Avatar name={g.nome} className={styles.face} />
            <span className={styles.text}><strong>{g.nome}</strong>{g.email}<span>{place(g)}</span></span>
            <span className={styles.tags}><em>{ROLES[g.papel][0]}</em>{g.convite && <em className={styles.wait}>{late(g) ? "Convite vencido" : "Convite pendente"}</em>}</span>
          </Tag></li>;
        })}
        {!query && mine && <li><button type="button" className={styles.new} onClick={() => setEdit(BLANK)}><Icon name="plus" size={40} /><strong>Convidar gestor</strong><span>Gerente ou financeiro.</span></button></li>}
      </ul>}</Paged>
      {!found.length && query && <Empty action={<button type="button" className={styles.link} onClick={() => setQuery("")}>Limpar busca</button>}>Nenhum gestor com “{query.trim()}”.</Empty>}
      <section className={styles.roles}>
        <h2>O que cada papel pode fazer</h2>
        <table>
          <thead><tr><td />{Object.values(ROLES).map(([name]) => <th key={name} scope="col">{name}</th>)}</tr></thead>
          <tbody>{WHAT.map(([name, what]) => <tr key={what}><th scope="row">{name}</th>{PAPERS.map((papel) => [papel, allows(papel, what)]).map(([papel, ok]) => <td key={papel} className={ok ? "" : styles.no}><BrandMark state={ok ? "join" : "empty"} /><span className="sr-only">{ROLES[papel][0]} {ok ? "pode" : "não pode"}</span></td>)}</tr>)}</tbody>
        </table>
      </section>
      <p className={styles.note}>{!mine && `Você vê os gestores, mas não edita. Quer mudar algo? ${askText(settings, "pessoas")} `}{!mine && <><button type="button" className={styles.link} onClick={() => setLeaving(true)}>Deixar a empresa</button><br /></>}{!LIVE && "Demonstração: os papéis já mudam o que cada pessoa vê. A proteção de verdade, com login de cada um, vem com o sistema. Nenhum convite é enviado por e-mail."}</p>
      {leaving && <LeaveSheet settings={settings} onClose={() => setLeaving(false)} />}
      {edit && <ManagerSheet key={edit.id || "novo"} who={edit} last={only(edit)} self={actor(settings).id === edit.id} units={unidades} taken={gestores.filter((g) => g.id !== edit.id).map((g) => g.email.toLowerCase())} onLeave={() => { setEdit(null); setLeaving(true); }} onClose={() => setEdit(null)} />}
    </>
  );
}
