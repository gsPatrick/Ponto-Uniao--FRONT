"use client";
import { useEffect, useRef, useState } from "react";
import useAdmin from "@/hooks/useAdmin";
import { adminNow } from "@/services/admin/store";

const PAUSE = 250;
/**
 * Lista longa, que a API filtra e busca: const feitos = useLong(paidNow, f.kind, f.query, f.tab === "feitos").
 * Enquanto a pessoa digita, espera; enquanto a resposta não chega, fica a anterior. null: aba que não é longa, ou demonstração.
 */
export default function useLong(read, kind, query, on) {
  useAdmin(adminNow); // a parte que chega redesenha a tela
  const [asked, ask] = useState(query), last = useRef(null);
  useEffect(() => { const t = setTimeout(() => ask(query), query ? PAUSE : 0); return () => clearTimeout(t); }, [query]);
  const now = on ? read(kind, query ? asked : "") : null;
  if (now) last.current = now;
  return on ? now ?? last.current : null;
}
