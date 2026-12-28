"use client";
/** Arquivos e guarda: onde os arquivos ficam, se a conexão responde, e por quanto tempo cada coisa fica. A chave da Cloudflare fica no servidor e nunca aparece aqui. */
import BrandIcon from "@/components/atoms/BrandIcon/BrandIcon";
import Icon from "@/components/atoms/Icon/Icon";
import { Card, Level, SaveBar } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useAdmin from "@/hooks/useAdmin";
import useRuleDraft from "@/hooks/useRuleDraft";
import Link from "next/link";
import { space } from "@/lib/file";
import { count } from "@/lib/missions";
import TestStorage from "@/components/admin/AdminSettings/TestStorage";
import { FREE_GB, storageNow } from "@/services/admin/armazenamento";
import RuleCards from "./RuleCards";
import styles from "./System.module.css";

function Place() {
  const s = useAdmin(storageNow), free = FREE_GB * 1e9, cloud = s?.onde === "cloudflare";
  if (!s) return null;
  const size = space(s.bytes);
  return (
    <Card title="Onde ficam os arquivos">
      <div className={styles.place}>
        {cloud ? <BrandIcon name="cloudflare" size={44} /> : <span className={styles.round} aria-hidden="true"><Icon name="disk" size={22} /></span>}
        <div><strong>{cloud ? "Cloudflare" : "Neste servidor"}</strong><p className={styles.say}>{s.quantos ? `${count(s.quantos, "arquivo", "arquivos")}, ${size}.` : "Nenhum arquivo ainda."} Vão embaralhados: só o Ponto União consegue abrir.{s.guardados > 0 && ` ${count(s.guardados, "é documento", "são documentos")} de quem já saiu, com dia para apagar.`}</p></div>
      </div>
      {cloud && <div className={styles.space}><Level at={s.bytes} of={free} alert={s.bytes > free * 0.8} text={s.bytes > free ? `Passou dos ${FREE_GB} GB grátis. A Cloudflare cobra o que passar.` : `${size} de ${FREE_GB} GB grátis`} /></div>}
      <TestStorage />
      <Link className={styles.link} href="/admin/configuracoes?topico=espaco">Ver o espaço completo<Icon name="arrow" size={18} /></Link>
    </Card>
  );
}
export default function Files() {
  const draft = useRuleDraft("arquivos");
  return <div className={kit.topic}><Place /><RuleCards topic="arquivos" draft={draft} /><SaveBar {...draft.bar} /></div>;
}
