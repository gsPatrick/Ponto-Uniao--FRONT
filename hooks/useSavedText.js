"use client";
import { useCallback, useState } from "react";

const KEY = "ponto.admin.rascunhos";
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };
/** Um texto que não se perde: fica nesta aba até ser enviado, mesmo se a folha fechar ou o envio falhar. const [text, setText, clear] = useSavedText(id); */
export default function useSavedText(id) {
  const [text, put] = useState(() => read()[id] || "");
  const set = useCallback((next) => { put(next); const { [id]: _, ...rest } = read(); try { sessionStorage.setItem(KEY, JSON.stringify(next ? { ...rest, [id]: next } : rest)); } catch {} }, [id]);
  return [text, set, useCallback(() => set(""), [set])];
}
