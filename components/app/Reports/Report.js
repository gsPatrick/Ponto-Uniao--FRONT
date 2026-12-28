"use client";
/** Um relatório aberto. Os filtros ficam no endereço: atualizar, voltar e guardar o link caem no mesmo lugar. */
import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Art from "@/components/admin/Kit/Art";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Select from "@/components/atoms/Select/Select";
import { PageHead } from "@/components/app/Page/Page";
import Problem from "@/components/app/Problem/Problem";
import Pagination from "@/components/molecules/Pagination/Pagination";
import Search from "@/components/molecules/Search/Search";
import TextField from "@/components/molecules/TextField/TextField";
import useAction from "@/hooks/useAction";
import useExport from "@/hooks/useExport";
import useReport from "@/hooks/useReport";
import useSettings from "@/hooks/useSettings";
import { unitsOf } from "@/lib/company";
import { parse, ROLES, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { datesProblem, PERIODS, SIZE } from "@/lib/reports";
import { act } from "@/services/act";
import { reportPdf, reportSheet, spanText } from "@/services/reports";
import { storeOf } from "@/services/settings";
import styles from "./Reports.module.css";

const KEYS = ["periodo", "de", "ate", "unidade", "funcao", "situacao", "busca"], NONE = { periodo: "mes", de: "", ate: "", unidade: "", funcao: "", situacao: "", busca: "" };
const dayName = (d) => parse(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).replaceAll(" de ", " ").replace(".", "");

export default function Report({ area, report, back }) {
  const params = useSearchParams(), path = usePathname(), top = useRef(null), [settings] = useSettings(storeOf(area));
  const [f, setF] = useState(() => { const got = Object.fromEntries(KEYS.map((k) => [k, params.get(k) || NONE[k]])); return { ...got, periodo: PERIODS.some(([p]) => p === got.periodo) ? got.periodo : "mes" }; }), [page, setPage] = useState(1);
  const wrong = report.still ? "" : datesProblem(f), { data, loading, problem, again } = useReport(area, report, f, page, !!wrong), sheet = useExport(), pdf = useAction();
  useEffect(() => { const q = new URLSearchParams({ ver: report.id, ...Object.fromEntries(KEYS.filter((k) => f[k] !== NONE[k] && (f.periodo === "datas" || !["de", "ate"].includes(k))).map((k) => [k, f[k]])) }); window.history.replaceState(null, "", `${path}?${q}`); }, [f, path, report.id]);
  const set = (k) => (v) => { setF((was) => ({ ...was, [k]: v, ...(k === "periodo" && v === "datas" && !was.de && { de: `${today().slice(0, 8)}01`, ate: today() }) })); setPage(1); };
  const has = (k) => report.filters.includes(k), units = area === "empresa" ? unitsOf(settings) : [], states = data?.situacoes ?? [];
  const chosen = [["Unidade", units.find((u) => u.id === f.unidade)?.nome], ["Função", ROLES.find((r) => r.id === f.funcao)?.name], ["Situação", states.find((s) => s.id === f.situacao)?.nome], ["Busca", f.busca.trim()]].filter(([, v]) => v);
  const filtered = KEYS.some((k) => !["de", "ate"].includes(k) && f[k] !== NONE[k]), empty = data && !data.total, [first, ...others] = data?.somas ?? [];
  const turn = (n) => { setPage(n); top.current?.scrollIntoView({ block: "start", behavior: "smooth" }); };
  const savePdf = async () => { if (await pdf.run(() => act("exportBills", () => reportPdf(area, report, f, chosen)))) notify("PDF baixado."); };
  const saveSheet = () => sheet.save(`ponto-uniao-${report.id}.csv`, () => reportSheet(area, report, f));
  return (
    <>
      <PageHead title={report.name} text={report.text} back={back} />
      <div className={styles.filters} role="group" aria-label="Filtros">
        {!report.still && <Select label="Período" options={PERIODS} value={f.periodo} onChange={set("periodo")} />}
        {has("unidade") && units.length > 1 && <Select label="Unidade" options={[["", "Todas as unidades"], ...units.map((u) => [u.id, u.nome])]} value={f.unidade} onChange={set("unidade")} />}
        {has("funcao") && <Select label="Função" options={[["", "Todas as funções"], ...ROLES.map((r) => [r.id, r.name])]} value={f.funcao} onChange={set("funcao")} />}
        {has("situacao") && states.length > 0 && <Select label="Situação" options={[["", "Todas as situações"], ...states.map((s) => [s.id, s.nome])]} value={f.situacao} onChange={set("situacao")} />}
        {has("busca") && <Search label="Buscar" value={f.busca} onChange={set("busca")} />}
      </div>
      {f.periodo === "datas" && !report.still && <div className={styles.dates}>
        <TextField tight type="date" label="De" value={f.de} max={f.ate || undefined} onChange={(e) => set("de")(e.target.value)} />
        <TextField tight type="date" label="Até" value={f.ate} min={f.de || undefined} onChange={(e) => set("ate")(e.target.value)} />
      </div>}
      {wrong ? <p className={styles.wrong} role="alert">{wrong}</p> : <>
        <Problem problem={problem} onRetry={again} />
        {!data && loading && <p className={styles.wait} role="status"><BrandMark state="loading" />Montando o relatório</p>}
        {data && <div ref={top} className={`${styles.result} ${loading ? styles.old : ""}`} aria-busy={loading}>
          <section className={styles.sum} aria-label="Resumo">
            <span className={styles.big}><Art id={report.art} /></span>
            <div className={styles.first}><h2>{first?.nome}</h2><strong key={first?.valor} style={{ "--n": Math.max(6, first?.valor.length ?? 6) }}>{first?.valor}</strong><p>{spanText(data.periodo)}</p></div>
            <dl>{others.map((s) => <div key={s.nome}><dt>{s.nome}</dt><dd>{s.valor}</dd></div>)}</dl>
          </section>
          {empty ? (
            <div className={styles.empty}><BrandMark state="empty" /><p>{filtered ? "Nada encontrado com estes filtros." : "Nada neste mês ainda. Veja outro período."}</p><Button variant="secondary" onClick={() => { setF({ ...NONE, periodo: "tudo" }); setPage(1); }}>Ver desde o começo</Button></div>
          ) : (
            <section className={styles.box} aria-label="Linhas do relatório">
              <div className={styles.bar}>
                <h2>{data.total.toLocaleString("pt-BR")} {data.total === 1 ? "resultado" : "resultados"}</h2>
                <div className={styles.acts}><Button status={pdf.status} onClick={savePdf}>Baixar PDF</Button><Button variant="secondary" status={sheet.status} onClick={saveSheet}>Baixar planilha</Button></div>
              </div>
              <Problem problem={pdf.problem} onRetry={savePdf} /><Problem problem={sheet.problem} onRetry={saveSheet} />
              <ul key={`${page}${JSON.stringify(f)}`} className={styles.rows}>{data.itens.map((i, k) => (
                <li key={i.id} style={{ "--i": Math.min(k, 10) }} className={i.data ? "" : styles.noDay}>
                  {i.data && <time dateTime={i.data}>{dayName(i.data)}</time>}
                  <span className={styles.what}><strong>{i.texto}</strong>{i.apoio && <span>{i.apoio}</span>}</span>
                  <span className={styles.end}>{i.valor && <b>{i.valor}</b>}{i.selo && <span className={styles[i.selo.tom] || styles.espera}>{i.selo.texto}</span>}</span>
                </li>
              ))}</ul>
              <Pagination label="Páginas do relatório" page={page} size={SIZE} total={data.total} onPage={turn} />
            </section>
          )}
        </div>}
      </>}
    </>
  );
}
