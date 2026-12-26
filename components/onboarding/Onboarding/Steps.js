"use client";
/** As sete etapas do autônomo. Todas recebem o rascunho (d), save, os arquivos em memória e tried (já tentou avançar). */
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Icon from "@/components/atoms/Icon/Icon";
import Chips from "@/components/molecules/Chips/Chips";
import PhotoPick from "@/components/molecules/PhotoPick/PhotoPick";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { choices } from "@/lib/config/listas";
import { useConfig } from "@/services/config";
import { WHAT, WHERE } from "@/lib/filters";
import { ROLES } from "@/lib/missions";
import { kit, PIX, pixOf } from "./fields";
import { Field, Group, Review } from "./parts";
import styles from "./Steps.module.css";

export function Dados(p) {
  const { d, save } = p;
  return (
    <>
      <p className={styles.fixed}><Icon name="lock" /><span>CPF <strong>{d.cpf}</strong></span></p>
      <Field id="nome" {...p} />
      <div className={styles.two}><Field id="nascimento" {...p} /><Field id="celular" {...p} /></div>
      <div>
        {!d.semMae && <Field id="mae" {...p} />}
        <Checkbox checked={d.semMae} onChange={(semMae) => save({ semMae, mae: "" })}>O nome da mãe não está no meu documento</Checkbox>
      </div>
      <Group title="Contato de emergência" text="Opcional. Quem avisar se algo acontecer.">
        <div className={styles.two}><Field id="contatoNome" {...p} /><Field id="contatoTelefone" {...p} /></div>
      </Group>
    </>
  );
}
export function Documento({ d, save, pick }) {
  return (
    <>
      <Segmented label="Tipo de documento" options={[{ id: "rg", name: "RG" }, { id: "cnh", name: "CNH" }]} value={d.documento} onChange={(documento) => save({ documento })} />
      <div className={styles.photos}>
        <PhotoPick label="Frente" hint="O lado com a sua foto." {...pick("frente")} />
        <PhotoPick flip label="Verso" hint="O lado com os números." {...pick("verso")} />
      </div>
      <p className={styles.soft}>Tire o documento do plástico e fuja do reflexo. A foto não fica salva neste aparelho.</p>
    </>
  );
}
export function Selfie({ pick }) {
  return (
    <>
      <PhotoPick round camera="user" label="Seu rosto de frente" hint="Em um lugar claro, sem boné nem óculos escuros." {...pick("selfie")} />
      <p className={styles.soft}>Usamos só para comparar com o seu documento. As lojas não recebem esta foto.</p>
    </>
  );
}
const DAYS = WHAT.find((f) => f.id === "dias").options;
const NEAR = WHERE.find((f) => f.id === "distancia").options;
export function Trabalho({ d, save }) {
  const { opcoes, desligados } = useConfig();
  return (
    <>
      <Group title="O que você quer fazer?"><Chips label="Funções" all="Todas" options={ROLES.map((r) => [r.id, r.name])} value={d.funcoes} onChange={(funcoes) => save({ funcoes })} /></Group>
      <Group title="Até que distância?"><Chips label="Distância" options={NEAR} value={d.distancia} onChange={(distancia) => save({ distancia })} /></Group>
      <Group title="Quais dias?"><Chips label="Dias" all="Todos" options={DAYS} value={d.dias} onChange={(dias) => save({ dias })} /></Group>
      <Group title="Como você vai?"><Chips label="Transporte" options={choices(opcoes.transporte, d.transporte, desligados.transporte)} value={d.transporte} onChange={(transporte) => save({ transporte })} /></Group>
      <Group title="Já trabalhou com"><Chips label="Experiências" all="Nada disso ainda" options={choices(opcoes.experiencias, d.experiencias)} value={d.experiencias} onChange={(experiencias) => save({ experiencias })} /></Group>
      <p className={styles.soft}>Dá para mudar tudo isso depois, nos filtros de Missões.</p>
    </>
  );
}
const PIX_FIELD = { celular: "pixCelular", email: "pixEmail", aleatoria: "pixChave" };
export function Recebimento(p) {
  const { d, save } = p;
  const base = d[kit.FIELDS[PIX_FIELD[d.pixTipo]]?.from];
  const own = !!base && pixOf(d) === base;
  return (
    <>
      <Group title="Qual é a sua chave Pix?"><Chips label="Tipo de chave" options={PIX} value={d.pixTipo} onChange={(pixTipo) => save({ pixTipo })} /></Group>
      {d.pixTipo === "cpf" ? <><p key="cpf" className={styles.key}><Icon name="wallet" size={24} /><strong>{pixOf(d)}</strong></p><p className={styles.soft}>A chave CPF é sempre o seu. Para usar outra, escolha um dos outros tipos.</p></>
        : (
          <div key={d.pixTipo} className={styles.drop}>
            <Field id={PIX_FIELD[d.pixTipo]} {...p} hint={own ? "É o do seu cadastro. Mude se a sua chave for outra." : undefined} />
            {!own && base && <button type="button" className={styles.reset} onClick={() => save({ [PIX_FIELD[d.pixTipo]]: null })}>Usar o do cadastro</button>}
          </div>
        )}
      <p className={styles.soft}>O repasse é semanal, por Pix, depois que a loja confirma as horas. A conta precisa estar no seu nome. Pix para outra pessoa não é aceito.</p>
    </>
  );
}
const names = (list, options, all) => (list.length ? options.filter(([id]) => list.includes(id)).map(([, n]) => n).join(", ") : all);
export function Revisao(p) {
  const { d } = p;
  return <Review {...p} sureText="Confirmo que os dados são meus e estão certos." rows={{
    dados: [d.nome, `CPF ${d.cpf}`, d.nascimento, d.celular],
    endereco: [`${d.rua}, ${d.numero}${d.complemento ? `, ${d.complemento}` : ""}`, `${d.bairro}, ${d.cidade}, ${d.uf}`],
    documento: [`${d.documento.toUpperCase()}, frente e verso`],
    selfie: ["Foto do rosto"],
    trabalho: [names(d.funcoes, ROLES.map((r) => [r.id, r.name]), "Todas as funções"), `${names([d.distancia], NEAR)}. ${names(d.dias, DAYS, "Todos os dias")}`],
    recebimento: [`Pix: ${pixOf(d)}`],
  }} />;
}
