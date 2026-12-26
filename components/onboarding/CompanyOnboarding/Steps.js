"use client";
/** As etapas do cadastro da empresa. Todas recebem o mesmo que as do autônomo. */
import { useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { BILLING as BILLS } from "@/components/company/CompanyAccount/fields";
import Chips from "@/components/molecules/Chips/Chips";
import FilePick from "@/components/molecules/FilePick/FilePick";
import PhotoPick from "@/components/molecules/PhotoPick/PhotoPick";
import Segmented from "@/components/molecules/Segmented/Segmented";
import TextField from "@/components/molecules/TextField/TextField";
import { ACCESS, GIVE } from "@/lib/company";
import { choices, nameIn } from "@/lib/config/listas";
import { papersOf, sentDocs, signupDocs } from "@/lib/docs";
import { BILLING } from "@/lib/rules";
import { configNow, useConfig } from "@/services/config";
import { EMAIL_MAX, hideCpf, isEmail } from "@/lib/validate";
import { Endereco, Field, Group, Review } from "../Onboarding/parts";
import look from "../Onboarding/Steps.module.css";
import { MAIL_ERROR } from "./fields";
import styles from "./Steps.module.css";

/** As mesmas opções da Conta da empresa. */
const optionsOf = (groups, id) => groups.flatMap((g) => g.items).find((x) => x.id === id).options;
const LIMITS = optionsOf(BILLS, "limite");
const nameOf = (options, id) => options.find(([x]) => x === id)?.[1];
const PEOPLE_MAX = 30; // o mesmo limite da API
const TIES = [{ id: "socio", name: "Sócio ou dono" }, { id: "procurador", name: "Tenho procuração" }];
const WAYS = [{ id: "boleto", name: "Boleto" }, { id: "pix", name: "Pix" }];

export function Empresa(p) {
  const { d, save, tried } = p;
  const miss = tried && !d.segmento;
  const { opcoes, desligados } = useConfig();
  return (
    <>
      <div className={styles.known}><BrandMark state="join" /><p><strong>{d.razao}</strong>CNPJ {d.cnpj}{d.atividade && <span>{d.atividade}</span>}</p></div>
      <div className={look.two}><Field id="nome" {...p} /><Field id="telefone" {...p} /></div>
      <div data-falta={miss || undefined} tabIndex={miss ? -1 : undefined}>
        <Group title="Que tipo de negócio é?"><Chips label="Tipo de negócio" options={choices(opcoes.segmentos, d.segmento, desligados.segmentos)} value={d.segmento} onChange={(segmento) => save({ segmento })} />
          {miss && <p role="alert" className={styles.miss}>Escolha um tipo.</p>}</Group>
      </div>
    </>
  );
}
export function Responsavel(p) {
  const { d, save } = p;
  return (
    <>
      <p className={look.soft}>É quem responde pela empresa aqui. Costuma ser você.</p>
      <Field id="respNome" {...p} />
      <div className={look.two}><Field id="respCpf" {...p} hint="Só para conferir com o documento." /><Field id="respCelular" {...p} /></div>
      <Group title="Qual é o vínculo com a empresa?"><Segmented label="Vínculo" options={TIES} value={d.vinculo} onChange={(vinculo) => save({ vinculo })} /></Group>
      {d.vinculo === "procurador" && <p key="p" className={`${look.soft} ${look.drop}`}>Na próxima etapa, envie também a procuração.</p>}
    </>
  );
}
/** No cadastro, estes dois dizem também o que serve no lugar. Vale enquanto a equipe não troca a ajuda no painel. */
const HINTS = { "contrato-social": ["A última versão registrada.", "Ou estatuto, ou certificado MEI. PDF ou foto."], procuracao: ["Se quem usa a conta não for sócio da empresa.", "Em nome de quem responde pela empresa."] };
const hintOf = ({ id, hint, exigido }) => { const text = HINTS[id]?.[0] === hint ? HINTS[id][1] : hint; return exigido ? text : `Opcional. ${text}`.trim(); };
/** "Contrato social, procuração e documento": o que foi enviado, com o do responsável no fim. */
function papersText(d) {
  const sent = sentDocs("empresa", d), names = signupDocs("empresa", d).filter((x) => sent[x.id] && x.id !== "responsavel").map((x, i) => (i ? x.name.charAt(0).toLowerCase() + x.name.slice(1) : x.name));
  return names.length ? `${names.join(", ")} e documento` : "Documento de quem responde";
}
export function Documentos({ d, pick }) {
  const field = (x) => { const [paper] = papersOf(x), p = { label: x.name, hint: hintOf(x), ...pick(paper) }; return x.exigido ? p : { ...p, missing: false }; };
  return (
    <>
      {signupDocs("empresa", d).filter((x) => x.id !== "responsavel").map((x) => (x.photo ? <PhotoPick key={x.id} {...field(x)} /> : <FilePick key={x.id} {...field(x)} />))}
      <Group title={`RG ou CNH de ${d.respNome.trim().split(" ")[0] || "quem responde"}`}>
        <div className={look.photos}><PhotoPick label="Frente" hint="O lado com a foto." {...pick("frente")} /><PhotoPick flip label="Verso" hint="O lado com os números." {...pick("verso")} /></div>
      </Group>
      <p className={look.soft}>Não precisa do cartão do CNPJ: a consulta na Receita já resolveu. Os arquivos não ficam salvos neste aparelho.</p>
    </>
  );
}
export function Unidade(p) {
  return (
    <>
      <p className={look.soft}>É para onde as pessoas vão. {p.d.cepLido && "O endereço veio do CNPJ ou do CEP: troque se a loja for em outro lugar."}</p>
      <Field id="unidade" {...p} />
      <Endereco {...p} />
      <Field id="chegada" {...p} />
      <p className={look.soft}>Tem mais unidades? Dá para adicionar todas depois, em Conta.</p>
    </>
  );
}
export function Equipe({ d, save, tried }) {
  const [asked, setAsked] = useState(false);
  const name = d.novoNome.trim();
  const mail = d.novoEmail.trim();
  const same = [d.email, ...d.gestores.map((g) => g.email)].some((m) => m.toLowerCase() === mail.toLowerCase());
  const okName = name.length > 2;
  const okMail = isEmail(mail) && !same;
  const left = tried && (name || mail);
  const put = (k) => (e) => { setAsked(false); save({ [k]: e.target.value }); };
  const add = () => {
    if (!okName || !okMail) return setAsked(true);
    setAsked(false);
    save({ gestores: [...d.gestores, { id: `g${Date.now()}`, nome: name, email: mail, papel: d.novoPapel, unidade: "", convite: true }], novoNome: "", novoEmail: "" });
  };
  const wrong = (ok) => ((asked || left) && !ok ? "error" : "idle");
  return (
    <>
      <p className={look.soft}>Opcional. Dá para seguir só com você e convidar depois.</p>
      <ul className={styles.people}>
        <li><Avatar name={d.respNome} className={styles.face} /><p><strong>{d.respNome}</strong>{ACCESS.dono[0]}</p></li>
        {d.gestores.map((g) => <li key={g.id}><Avatar name={g.nome} className={styles.face} /><p><strong>{g.nome}</strong>{ACCESS[g.papel][0]}, {g.email}</p>
          <button type="button" onClick={() => save({ gestores: d.gestores.filter((x) => x.id !== g.id) })}>Remover<span className="sr-only"> {g.nome}</span></button></li>)}
      </ul>
      {d.gestores.length >= PEOPLE_MAX ? <p className={look.soft}>Você chegou a {PEOPLE_MAX} convites. Os outros dá para fazer depois, em Conta.</p> : <div className={styles.add} role="group" aria-labelledby="convidar" onKeyDown={(e) => { if (e.key === "Enter" && e.target.matches("input")) { e.preventDefault(); add(); } }}>
        <h2 id="convidar">Convidar alguém</h2>
        <div className={look.two}>
          <TextField tight label="Nome" value={d.novoNome} onChange={put("novoNome")} maxLength={50} autoComplete="off" state={wrong(okName)} error="Escreva o nome." />
          <TextField tight label="E-mail" type="email" placeholder="nome@empresa.com" value={d.novoEmail} onChange={put("novoEmail")} maxLength={EMAIL_MAX} autoComplete="off" state={wrong(okMail)} error={same ? "Este e-mail já tem acesso." : MAIL_ERROR} />
        </div>
        <div className={styles.role}><strong>O que essa pessoa faz?</strong><Chips label="Papel" options={GIVE.map((k) => [k, ACCESS[k][0]])} value={d.novoPapel} onChange={(novoPapel) => save({ novoPapel })} />
          <p className={look.soft}>{ACCESS[d.novoPapel][1]}</p></div>
        <Button variant="secondary" full onClick={add}>Adicionar pessoa</Button>
        {left && <p role="alert" data-falta tabIndex={-1} className={styles.miss}>Falta tocar em Adicionar. Se não quiser convidar, apague o nome e o e-mail.</p>}
      </div>}
    </>
  );
}
/** Sem porcentagem nem conta de exemplo: o cadastro abre antes de a conta existir. */
export function Cobranca(p) {
  const { d, save } = p;
  return (
    <>
      <p className={look.soft}>{BILLING ? "Você paga só as horas trabalhadas, em uma fatura no fim do mês. Nada é cobrado agora." : "Você coloca saldo por Pix e publica com ele. Nada é cobrado agora."}</p>
      {!BILLING && <Group title="Quanto custa uma missão?" text="O valor de quem trabalha, mais a taxa do Ponto União. Você vê a taxa antes de publicar."><p className={look.soft}>Ao publicar, o valor fica separado. O que não for usado volta para o seu saldo.</p></Group>}
      <Field id="emailFatura" {...p} hint={d.emailFatura === null || d.emailFatura === d.email ? "É o do seu cadastro. Mude se o financeiro usar outro." : undefined} />
      {BILLING && <Group title="Como prefere pagar?"><Segmented label="Forma de pagamento" options={WAYS} value={d.pagamento} onChange={(pagamento) => save({ pagamento })} /></Group>}
      <Group title="Quer um limite por mês?" text="O Início avisa quando o gasto chegar perto."><div className={styles.thirds}><Chips label="Limite por mês" options={LIMITS} value={d.limite} onChange={(limite) => save({ limite })} /></div></Group>
      {BILLING && <Field id="pedido" {...p} />}
    </>
  );
}
export function Revisao(p) {
  const { d, kit } = p;
  return <Review {...p} sureText="Confirmo que os dados estão certos e que posso responder por esta empresa." rows={{
    empresa: [d.nome, `CNPJ ${d.cnpj}`, `${nameIn(configNow().opcoes.segmentos, d.segmento, configNow().desligados.segmentos)}, ${d.telefone}`],
    responsavel: [d.respNome, `CPF ${hideCpf(d.respCpf)}`, `${TIES.find((t) => t.id === d.vinculo).name}, ${d.respCelular}`],
    documentos: [papersText(d)],
    unidade: [d.unidade, `${d.rua}, ${d.numero}${d.complemento ? `, ${d.complemento}` : ""}`, `${d.bairro}, ${d.cidade}, ${d.uf}`],
    equipe: d.gestores.length ? [d.gestores.length === 1 ? `${d.respNome.split(" ")[0]} e ${d.gestores[0].nome.split(" ")[0]}` : `${d.respNome.split(" ")[0]} e mais ${d.gestores.length} pessoas`] : [`Só ${d.respNome.trim().split(" ")[0] || "você"}, por enquanto`],
    cobranca: [kit.valueOf("emailFatura", d), `${BILLING ? nameOf(WAYS.map((w) => [w.id, w.name]), d.pagamento) : "Saldo por Pix"}. ${d.limite === "0" ? "Sem limite" : `Limite de ${nameOf(LIMITS, d.limite)}`}`],
  }} />;
}
