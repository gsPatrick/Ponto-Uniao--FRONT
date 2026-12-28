"use client";
/** Contatos e empresa. Vazio, o contato some do site, dos e-mails e do aplicativo: nunca fica um botão que não abre nada. */
import BrandIcon from "@/components/atoms/BrandIcon/BrandIcon";
import Icon from "@/components/atoms/Icon/Icon";
import TextField from "@/components/molecules/TextField/TextField";
import { Card, SaveBar } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useContentDraft from "@/hooks/useContentDraft";
import { contactProblem, SOCIALS, socialUrl } from "@/lib/admin/content";
import { nomeDaRede } from "@/lib/config/arrumar";
import { digits, maskCnpj, maskPhone } from "@/lib/validate";
import styles from "./System.module.css";

const local = (v) => v.replace(/^55(?=\d{10,11}$)/, ""), phone = (v) => (v.startsWith("0800") ? v.replace(/^(0800)(\d{0,3})(\d*)$/, (_, a, b, c) => [a, b, c].filter(Boolean).join(" ")) : maskPhone(local(v)));
/** Um contato: ícone, campo e o aviso do que está errado. Também em AdminStart. */
export function Field({ id, name, value, empty, hint, brand, icon, show = (v) => v, keep = (v) => v, onBlur, onChange, ...rest }) {
  const problem = contactProblem(id, value);
  return <div className={styles.contact}>{brand ? <BrandIcon name={brand} size={44} /> : <span className={styles.round} aria-hidden="true"><Icon name={icon} size={22} /></span>}
    <TextField label={name} value={show(value)} state={problem ? "error" : "idle"} error={problem} hint={value ? hint : empty} maxLength={200} autoComplete="off" onBlur={onBlur} onChange={(e) => onChange(keep(e.target.value))} {...rest} /></div>;
}
export default function Contacts() {
  const draft = useContentDraft("contatos"), c = draft.value("contatos"), e = draft.value("empresa"), p = draft.value("privacidade");
  const put = (id, now) => (k) => (v) => draft.set(id, { ...now, [k]: v }), contact = put("contatos", c), company = put("empresa", e), privacy = put("privacidade", p), net = (r, v) => draft.set("contatos", { ...c, redes: { ...c.redes, [r]: v } });
  const nobody = !c.whatsapp && !c.telefone && !c.email;
  return (
    <div className={kit.topic}>
      <Card title="Falar com a gente" text={nobody ? "Ainda vazio. Por enquanto, as pessoas e as empresas falam só pelo suporte do aplicativo." : "Muda na hora no site, no aplicativo e nos próximos e-mails."}>
        <div className={styles.fields}>
          <Field id="whatsapp" brand="whatsapp" name="WhatsApp" value={c.whatsapp} show={phone} keep={(v) => digits(v).slice(0, 13)} inputMode="tel" hint="Com DDD. O botão abre a conversa." empty="Vazio: o botão do WhatsApp não aparece." onChange={contact("whatsapp")} />
          {c.whatsapp && <Field id="mensagem" icon="chat" name="Mensagem que já vem escrita" value={c.whatsappMensagem} hint="A pessoa pode trocar antes de enviar." empty="Vazio: a conversa abre sem texto." onChange={contact("whatsappMensagem")} />}
          <Field id="telefone" icon="phone" name="Telefone" value={c.telefone} show={phone} keep={(v) => digits(v).slice(0, 11)} inputMode="tel" hint="Com DDD, ou 0800." empty="Vazio: o telefone não aparece." onChange={contact("telefone")} />
          <Field id="email" icon="mail" name="E-mail do suporte" value={c.email} type="email" inputMode="email" hint="Aparece no site e no fim dos e-mails." empty="Vazio: o e-mail não aparece." onChange={contact("email")} />
          <Field id="horario" icon="clock" name="Horário de atendimento" value={c.horario} hint="Aparece junto dos contatos." empty="Por exemplo: de segunda a sexta, das 9h às 18h." onChange={contact("horario")} />
          <Field id="endereco" icon="pin" name="Endereço de atendimento" value={c.endereco} hint="Aparece junto dos contatos." empty="Só se você atende as pessoas em algum lugar." onChange={contact("endereco")} />
        </div>
      </Card>
      <Card title="Redes sociais" text="Escreva só o nome do perfil. O endereço se completa sozinho."><div className={styles.fields}>{SOCIALS.map((r) => <Field key={r} id={r} brand={r} name={nomeDaRede(r)} value={c.redes[r] ?? ""} hint="Aparece no fim do site." empty="Vazio: não aparece no site." onChange={(v) => net(r, v)} onBlur={(ev) => net(r, socialUrl(r, ev.target.value))} />)}</div></Card>
      <Card title="Dados da empresa" text="Vão nos termos, nas faturas e nos comprovantes. O que já foi emitido não muda.">
        <div className={styles.fields}>
          <Field id="razao" icon="doc" name="Razão social" value={e.razao} hint="Igual à do CNPJ." empty="Preencha antes de começar: os termos precisam dela." onChange={company("razao")} />
          <Field id="cnpj" icon="shield" name="CNPJ" value={e.cnpj} show={maskCnpj} keep={(v) => maskCnpj(v).replace(/[^A-Z0-9]/g, "")} hint="Aparece nos termos e nos papéis." empty="Preencha antes de começar: os termos precisam dele." onChange={company("cnpj")} />
          <Field id="sede" icon="home" name="Endereço da sede" value={e.endereco} hint="Aparece nos termos." empty="Preencha antes de começar: os termos precisam dele." onChange={company("endereco")} />
          <Field id="nomeDaTaxa" icon="wallet" name="Nome da taxa" value={e.nomeDaTaxa} hint="Como a empresa vê a taxa. Quem trabalha não vê." empty="Escreva um nome para a taxa." onChange={company("nomeDaTaxa")} />
          <Field id="rodape" icon="edit" name="Frase do fim do site" value={e.rodape} hint="Uma frase curta." empty="Vazio: a frase não aparece." onChange={company("rodape")} />
          <Field id="papel" icon="download" name="Frase do fim dos papéis" value={e.papel} hint="Vai em faturas e comprovantes." empty="Vazio: a frase não aparece." onChange={company("papel")} />
        </div>
      </Card>
      <Card title="Privacidade" text="A lei de proteção de dados pede uma pessoa responsável.">
        <div className={styles.fields}>
          <Field id="encarregado" icon="user" name="Quem cuida dos dados" value={p.encarregado} hint="O nome aparece na Política de Privacidade." empty="Combine com o advogado quem será." onChange={privacy("encarregado")} />
          <Field id="email" icon="lock" name="E-mail de quem cuida dos dados" value={p.email} type="email" inputMode="email" hint="Aparece na Política de Privacidade." empty="Vazio: os pedidos chegam só pelo aplicativo." onChange={privacy("email")} />
        </div>
      </Card>
      <SaveBar {...draft.bar} />
    </div>
  );
}
