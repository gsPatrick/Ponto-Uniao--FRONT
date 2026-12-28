"use client";
/**
 * Os anexos de uma mensagem que ainda não foi enviada. Cada um segue sozinho: preparar, enviar, falhar, tentar de novo ou sair.
 *   const files = useAttachments();
 *   <AttachField files={files} />
 *   files.ready    [{ id, tipo, nome, tamanho }] para pôr na mensagem
 *   files.waiting  algum ainda está a caminho; files.failed  algum falhou
 *   files.sent()   depois do sucesso: limpa a lista e mantém os arquivos na conversa
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { prepare } from "@/lib/attach";
import { ATTACH_EACH } from "@/lib/rules";
import { explain } from "@/lib/problems";
import { dropAttachments, dropUnsent, sendAttachment, sweepAttachments } from "@/services/attachments";

let serial = 0;
export default function useAttachments() {
  const [list, setList] = useState([]);
  const [note, setNote] = useState("");
  const jobs = useRef(new Map()); // key → AbortController
  const now = useRef(list);
  const alive = useRef(true);
  const put = useCallback((fn) => { now.current = fn(now.current); if (alive.current) setList(now.current); }, []);
  const change = useCallback((key, patch) => put((l) => l.map((x) => (x.key === key ? { ...x, ...patch } : x))), [put]);

  useEffect(() => {
    alive.current = true;
    const running = jobs.current;
    sweepAttachments();
    return () => { // fechou sem enviar: nada fica para trás
      alive.current = false;
      running.forEach((j) => j.abort());
      now.current.forEach((x) => x.url && URL.revokeObjectURL(x.url));
      dropUnsent(now.current.filter((x) => x.item).map((x) => x.item.id));
      now.current = [];
    };
  }, []);

  const send = useCallback(async (key, picked, done) => {
    const job = new AbortController();
    jobs.current.set(key, job);
    try {
      let file = done;
      if (!file) {
        file = await prepare(picked);
        if (job.signal.aborted) return;
        change(key, { file, nome: file.name, tamanho: file.size, pdf: file.type === "application/pdf", url: file.type === "application/pdf" ? "" : URL.createObjectURL(file) });
      }
      change(key, { state: "enviando", progress: 0, error: "" });
      const item = await sendAttachment(file, { signal: job.signal, onProgress: (progress) => change(key, { progress }) });
      if (job.signal.aborted) return void dropAttachments([item.id]);
      change(key, { state: "pronto", item });
    } catch (e) {
      if (job.signal.aborted) return;
      const p = explain(e);
      if (p.next === "entrar") window.dispatchEvent(new Event("sessao"));
      change(key, { state: "erro", refused: !!e.refused, error: e.refused ? e.message : p.text });
    } finally { if (jobs.current.get(key) === job) jobs.current.delete(key); }
  }, [change]);

  const add = useCallback((files) => {
    const room = ATTACH_EACH - now.current.length, some = [...files];
    setNote(some.length > room ? `${ATTACH_EACH === 1 ? "Cabe 1 anexo" : `Cabem até ${ATTACH_EACH} anexos`} por mensagem. Envie os outros na próxima.` : "");
    for (const picked of some.slice(0, Math.max(0, room))) {
      const key = ++serial;
      put((l) => [...l, { key, picked, nome: picked.name || "Foto", tamanho: picked.size, state: "lendo", progress: 0, error: "", url: "" }]);
      send(key, picked);
    }
  }, [put, send]);
  const remove = useCallback((key) => {
    const x = now.current.find((y) => y.key === key);
    jobs.current.get(key)?.abort();
    if (x?.url) URL.revokeObjectURL(x.url);
    if (x?.item) dropAttachments([x.item.id]);
    setNote("");
    put((l) => l.filter((y) => y.key !== key));
  }, [put]);
  const retry = useCallback((key) => { const x = now.current.find((y) => y.key === key); if (x) send(key, x.picked, x.file); }, [send]);
  const sent = useCallback(() => { now.current.forEach((x) => x.url && URL.revokeObjectURL(x.url)); setNote(""); put(() => []); }, [put]);

  return {
    list, note, add, remove, retry, sent, full: list.length >= ATTACH_EACH,
    ready: list.filter((x) => x.item).map((x) => x.item), waiting: list.some((x) => x.state === "lendo" || x.state === "enviando"), failed: list.some((x) => x.state === "erro"),
  };
}
