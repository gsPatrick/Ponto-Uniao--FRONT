"use client";
/**
 * DocumentViewer: mostra um documento com zoom, giro e detalhes ao lado.
 *
 * file:    File escolhido pela pessoa (imagem ou PDF), ou
 * pages:   [{ name, src }] com as imagens prontas
 * pdf:     papel do sistema: onde a API entrega o arquivo. Ele baixa inteiro, em PDF
 * details: [[nome, valor]]; status: a situação; children: ações extras
 * keep:    dá para baixar? Os termos, não
 * Mover: arrastar. Aproximar: botões, pinça, roda ou dois toques.
 */
import { useEffect, useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Pagination from "@/components/molecules/Pagination/Pagination";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { notify } from "@/lib/notify";
import { dressed, fileName, saveBlob, savePaper, toPng } from "./save";
import styles from "./DocumentViewer.module.css";

const MAX = 4;
const TABS = 3; // com mais partes, os nomes não cabem lado a lado
const START = { z: 1, x: 0, y: 0, r: 0 };

export default function DocumentViewer({ file, pages, pdf: from, name, details, status, keep = true, children }) {
  const [url, setUrl] = useState("");
  const [at, setAt] = useState(0);
  const [view, setView] = useState(START);
  const [drag, setDrag] = useState(false);
  const stage = useRef(null);
  const fingers = useRef(new Map());
  const page = pages?.[at];
  const [nice, setNice] = useState({});
  const shown = nice[page?.src] || page?.src;
  const pdf = (file ?? page?.file)?.type === "application/pdf";

  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  // O papel do sistema ganha as letras da marca.
  useEffect(() => {
    if (!page?.paper) return;
    let on = true;
    dressed(page.src).then((src) => { if (on) setNice({ [page.src]: src }); });
    return () => { on = false; };
  }, [page]);

  // Não deixa a imagem fugir da área.
  const move = (fn) => setView((v) => {
    const n = { ...v, ...fn(v) };
    n.z = Math.min(MAX, Math.max(1, n.z));
    const { offsetWidth: w, offsetHeight: h } = stage.current;
    const [mx, my] = [((n.z - 1) * w) / 2, ((n.z - 1) * h) / 2];
    return { ...n, x: Math.min(mx, Math.max(-mx, n.x)), y: Math.min(my, Math.max(-my, n.y)) };
  });
  const zoom = (by) => move((v) => { const z = Math.min(MAX, Math.max(1, v.z * by)); return { z, x: (v.x * z) / v.z, y: (v.y * z) / v.z }; });

  // A roda precisa de um ouvinte não passivo para a folha não rolar junto.
  const wheel = useRef();
  wheel.current = (e) => { if (!e.ctrlKey && view.z === 1 && e.deltaY > 0) return; e.preventDefault(); zoom(Math.exp(-e.deltaY / 300)); };
  useEffect(() => {
    if (pdf) return;
    const el = stage.current;
    const on = (e) => wheel.current(e);
    el.addEventListener("wheel", on, { passive: false });
    return () => el.removeEventListener("wheel", on);
  }, [pdf]);

  const down = (e) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, e); setDrag(true); };
  const up = (e) => { fingers.current.delete(e.pointerId); if (!fingers.current.size) setDrag(false); };
  const slide = (e) => {
    const f = fingers.current;
    const old = f.get(e.pointerId);
    if (!old) return;
    const other = [...f].find(([id]) => id !== e.pointerId)?.[1];
    const far = (p) => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
    if (other) zoom(far(e) / Math.max(1, far(old)));
    else { const [dx, dy] = [e.clientX - old.clientX, e.clientY - old.clientY]; move((v) => ({ x: v.x + dx, y: v.y + dy })); }
    f.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
  };
  const keys = (e) => {
    const step = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key];
    if (step && view.z > 1) { e.preventDefault(); move((v) => ({ x: v.x + step[0], y: v.y + step[1] })); }
    else if (e.key === "+" || e.key === "=") zoom(1.5);
    else if (e.key === "-") zoom(1 / 1.5);
  };
  const save = async () => {
    try {
      if (page?.paper) await savePaper({ id: name, pdf: from, pages });
      else if (file ?? page?.file) saveBlob(file ?? page.file, (file ?? page.file).name);
      else saveBlob(await toPng(page.src), fileName(name, page.name));
      notify("Documento baixado.");
    } catch { notify("Não foi possível baixar. Tente de novo."); }
  };

  const turn = (i) => { setAt(i); setView(START); };

  return (
    <div className={styles.root}>
      <div className={styles.left}>
        {pages?.length > TABS && <div className={styles.turn}><Pagination label="Páginas do documento" page={at + 1} size={1} total={pages.length} onPage={(n) => turn(n - 1)} /></div>}
        {pages?.length > 1 && pages.length <= TABS && <Segmented label="Partes do documento" options={pages.map((p, i) => ({ id: i, name: p.name }))} value={at} onChange={turn} />}
        {pdf ? (url || page) && <iframe className={styles.pdf} src={page?.src || url} title={(file ?? page.file).name} /> : (
          <div ref={stage} className={`${styles.stage} ${drag ? styles.drag : ""} ${view.z > 1 ? styles.near : ""}`} tabIndex={0} role="group" aria-label="Documento. Use mais e menos para aproximar e as setas para mover."
            onPointerDown={down} onPointerMove={slide} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} onDoubleClick={() => (view.z > 1 ? setView({ ...START, r: view.r }) : zoom(2.2))}>
            <div className={styles.move} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {(url || page) && <img key={page?.src || url} src={shown || url} alt={page ? `${page.name} do documento` : file.name} draggable={false} data-side={view.r % 180 ? "" : undefined} style={{ rotate: `${view.r}deg` }} />}
            </div>
          </div>
        )}
        {!pdf && (
          <div className={styles.tools}>
            <button type="button" aria-label="Afastar" disabled={view.z <= 1} onClick={() => zoom(1 / 1.5)}><Icon name="minus" size={22} /></button>
            <span aria-live="polite">{Math.round(view.z * 100)}%</span>
            <button type="button" aria-label="Aproximar" disabled={view.z >= MAX} onClick={() => zoom(1.5)}><Icon name="plus" size={22} /></button>
            <button type="button" aria-label="Girar" onClick={() => setView((v) => ({ ...START, r: v.r + 90 }))}><Icon name="turn" size={22} /></button>
          </div>
        )}
      </div>
      <div className={styles.info}>
        <p className={styles.status}>{status}</p>
        <dl>{details.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {keep && <Button full onClick={save}>{page?.paper ? "Baixar PDF" : pages?.length > 1 ? `Baixar ${page.name.toLowerCase()}` : "Baixar"}</Button>}
        {children}
      </div>
    </div>
  );
}
