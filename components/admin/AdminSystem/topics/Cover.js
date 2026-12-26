"use client";
/** Seguro de acidentes: se está valendo, a partir de quando cobre e tudo o que a pessoa lê na folha dele. */
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import PhotoPick from "@/components/molecules/PhotoPick/PhotoPick";
import TextField from "@/components/molecules/TextField/TextField";
import { Card, Phrase, SaveBar, Setting, Toggle } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useContentDraft from "@/hooks/useContentDraft";
import useRuleDraft, { joinDrafts } from "@/hooks/useRuleDraft";
import { COVER_LIMITS } from "@/lib/admin/content";
import { APOIO, coverSrc, PASSO_DO_PEDIDO } from "@/lib/config/apoio";
import { frases } from "@/lib/regras-texto/frases";
import Lines from "./Lines";
import RuleCards from "./RuleCards";
import styles from "./System.module.css";

const { aviso: NOT_YET, nota: EXAMPLE, dados: [[, BLANK]] } = APOIO.seguro;
export default function Cover() {
  const rules = useRuleDraft("seguro"), draft = useContentDraft("seguro"), now = draft.value("seguro"), put = (p) => draft.set("seguro", { ...now, ...p }), base = { ...draft.extra, max: COVER_LIMITS.line }, live = frases(rules.values);
  // Ligar tira os avisos de "ainda não vale" e "é um exemplo"; desligar devolve. Só mexe no que ninguém escreveu.
  const turn = (valendo) => put({ valendo, aviso: valendo && now.aviso === NOT_YET ? "" : !valendo && !now.aviso ? NOT_YET : now.aviso, nota: valendo && now.nota === EXAMPLE ? "" : !valendo && !now.nota ? EXAMPLE : now.nota });
  const fact = (i, k, v) => put({ dados: now.dados.map((p, n) => (n === i ? p.map((x, m) => (m === k ? v : x)) : p)) });
  return (
    <div className={kit.topic}>
      {!rules.values.INSURANCE && <Card title="O seguro está desligado" text="Você já pode deixar tudo pronto. Para ele aparecer, ligue em Partes ligadas e desligadas." />}
      <Card title="O seguro existe?"><Setting name="O seguro está valendo" text="Ligue só depois de contratar uma seguradora." example={now.valendo ? "A pessoa vê os dados do contrato." : "A pessoa lê que ainda não está valendo."}><Toggle label="O seguro está valendo" value={now.valendo} onChange={turn} /></Setting></Card>
      <RuleCards topic="seguro" draft={rules} />
      <Card title="Dados do contrato" text="Só aparecem com o seguro valendo.">
        {now.dados.map(([name, value], i) => (
          <div key={i} className={`${styles.follow} ${styles.line} ${styles.pair} ${i ? "" : styles.after}`}>
            <div className={styles.fields}><TextField label={`Nome do dado ${i + 1}`} value={name} maxLength={COVER_LIMITS.fact} onChange={(e) => fact(i, 0, e.target.value)} /><TextField label={name.trim() || "Valor"} value={value === BLANK ? "" : value} placeholder="Falta preencher" maxLength={COVER_LIMITS.value} onChange={(e) => fact(i, 1, e.target.value || BLANK)} /></div>
            {now.dados.length > 1 && <button type="button" className={kit.out} aria-label={`Tirar: ${name || `dado ${i + 1}`}`} onClick={() => put({ dados: now.dados.filter((_, n) => n !== i) })}><Icon name="close" size={20} /></button>}
          </div>
        ))}
        {now.dados.length < COVER_LIMITS.facts && <Button variant="secondary" onClick={() => put({ dados: [...now.dados, ["", BLANK]] })}><Icon name="plus" />Pôr mais um dado</Button>}
      </Card>
      <Card title="Imagem do seguro" text="O cartão ou a folha da seguradora, se houver. Só aparece com o seguro valendo.">
        <PhotoPick label="Imagem do seguro" hint="JPG, PNG ou WEBP." value={now.imagem ? { src: coverSrc(now.imagem, "admin") } : null} onPick={({ src }) => put({ imagem: src })} />
        {now.imagem && <Button variant="secondary" onClick={() => put({ imagem: "" })}><Icon name="close" />Tirar a imagem</Button>}
      </Card>
      <Card title="O que cobre"><Lines one="Cobre" items={now.cobre} rules={{ ...base, keys: ["seguro_horas"] }} live={live} most={COVER_LIMITS.lines} add="Pôr mais uma linha" onChange={(cobre) => put({ cobre })} /></Card>
      <Card title="O que não cobre"><Lines one="Não cobre" items={now.naoCobre} rules={base} most={COVER_LIMITS.lines} add="Pôr mais uma linha" onChange={(naoCobre) => put({ naoCobre })} /></Card>
      <Card title="Como acionar" text="O que fazer depois de um acidente, na ordem.">
        <Lines one="Passo" items={now.passos} rules={base} most={COVER_LIMITS.lines} least={PASSO_DO_PEDIDO + 1} stays={(i) => i <= PASSO_DO_PEDIDO} hint={(i) => i === PASSO_DO_PEDIDO && "o do pedido"} add="Pôr mais um passo" onChange={(passos) => put({ passos })} />
      </Card>
      <Card title="Avisos na folha">
        <Phrase label="Aviso no alto" caption="Aviso no alto" value={now.aviso} rules={{ ...base, empty: true }} onChange={(aviso) => put({ aviso })} />
        <Phrase label="Observação no fim" caption="Observação no fim" value={now.nota} rules={{ ...base, max: COVER_LIMITS.note, empty: true }} onChange={(nota) => put({ nota })} />
      </Card>
      <SaveBar {...joinDrafts(rules, draft)} />
    </div>
  );
}
