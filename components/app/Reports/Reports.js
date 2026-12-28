"use client";
/** Relatórios: todos em um lugar só. Primeiro a lista; ao abrir um, os filtros, os totais, as linhas e o arquivo para baixar. */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Art from "@/components/admin/Kit/Art";
import Icon from "@/components/atoms/Icon/Icon";
import { PageHead } from "@/components/app/Page/Page";
import useSettings from "@/hooks/useSettings";
import { can } from "@/lib/company";
import { reportsOf } from "@/lib/reports";
import { useRules } from "@/services/rules";
import { storeOf } from "@/services/settings";
import Report from "./Report";
import styles from "./Reports.module.css";

export default function Reports({ area }) {
  const [settings] = useSettings(storeOf(area)), { values: { BILLING } } = useRules(), id = useSearchParams().get("ver"), company = area === "empresa", home = `/${area}/relatorios`;
  const topics = reportsOf(area, company ? { can: (need) => can(settings, need), bills: BILLING } : {});
  const open = topics.flatMap((t) => t.items).find((r) => r.id === id);
  if (open) return <Report key={open.id} area={area} report={open} back={{ href: home, name: "Todos os relatórios" }} />;
  return (
    <>
      <PageHead title="Relatórios" text="Escolha um, filtre do seu jeito e baixe em PDF ou planilha." />
      <div data-guia="relatorios" className={styles.topics}>
        {topics.map((t) => (
          <section key={t.topic} aria-labelledby={`t-${t.topic}`}>
            <h2 id={`t-${t.topic}`} className={styles.topic}>{t.topic}</h2>
            <ul className={styles.grid}>{t.items.map((r) => (
              <li key={r.id}><Link href={`${home}?ver=${r.id}`} className={styles.card}>
                <span className={styles.art}><Art id={r.art} /></span>
                <span className={styles.words}><strong>{r.name}</strong><span>{r.text}</span></span>
                <Icon name="arrow" size={20} />
              </Link></li>
            ))}</ul>
          </section>
        ))}
      </div>
    </>
  );
}
