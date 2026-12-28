"use client";
/** Arquivos e guarda: onde os arquivos ficam, se a conexão responde, e por quanto tempo cada coisa fica. A chave da Cloudflare fica no servidor e nunca aparece aqui. */
import { useState } from "react";
import BrandIcon from "@/components/atoms/BrandIcon/BrandIcon";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Problem from "@/components/app/Problem/Problem";
import { Card, Level, SaveBar } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useAction from "@/hooks/useAction";
import useAdmin from "@/hooks/useAdmin";
import useRuleDraft from "@/hooks/useRuleDraft";
import { fileSize } from "@/lib/file";
import { count } from "@/lib/missions";
import { act } from "@/services/act";
import { FREE_GB, storageNow, testStorage } from "@/services/admin/armazenamento";
import RuleCards from "./RuleCards";
import styles from "./System.module.css";

function Place() {
  const s = useAdmin(storageNow), { status, run, problem } = useAction(), [result, setResult] = useState(null), free = FREE_GB * 1e9, cloud = s?.onde === "cloudflare";
  if (!s) return null;
  const test = () => { setResult(null); run(async () => setResult(await act("testStorage", testStorage))); };
  const size = s.bytes < 1e9 ? fileSize(s.bytes) : `${(s.bytes / 1e9).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} GB`;
  return (
    <Card title="Onde ficam os arquivos">
      <div className={styles.place}>
        {cloud ? <BrandIcon name="cloudflare" size={44} /> : <span className={styles.round} aria-hidden="true"><Icon name="disk" size={22} /></span>}
        <div><strong>{cloud ? "Cloudflare" : "Neste servidor"}</strong><p className={styles.say}>{s.quantos ? `${count(s.quantos, "arquivo", "arquivos")}, ${size}.` : "Nenhum arquivo ainda."} Vão embaralhados: só o Ponto União consegue abrir.{s.guardados > 0 && ` ${count(s.guardados, "é documento", "são documentos")} de quem já saiu, com dia para apagar.`}</p></div>
      </div>
      {cloud && <div className={styles.space}><Level at={s.bytes} of={free} alert={s.bytes > free * 0.8} text={s.bytes > free ? `Passou dos ${FREE_GB} GB grátis. A Cloudflare cobra o que passar.` : `${size} de ${FREE_GB} GB grátis`} /></div>}
      <div className={styles.test}>
        <Button variant="secondary" loading={status === "loading"} onClick={test}>Testar agora</Button>
        <p role="status" className={styles.say}>{status === "loading" ? "Guardando e abrindo um arquivo de teste..." : result ? result.texto : "Guarda, abre e apaga um arquivo de teste."}</p>
      </div>
      <Problem problem={problem} />
    </Card>
  );
}
export default function Files() {
  const draft = useRuleDraft("arquivos");
  return <div className={kit.topic}><Place /><RuleCards topic="arquivos" draft={draft} /><SaveBar {...draft.bar} /></div>;
}
