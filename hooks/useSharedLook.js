"use client";
import { useEffect } from "react";
import { LIVE } from "@/lib/api";
import { THEMES } from "@/lib/themes";

/** O primeiro de cada lista é o padrão. */
const FITS = { tema: [...THEMES.map((t) => t.id), "auto"], menu: ["aberto", "recolhido", "escondido"], barra: ["fixo", "icones", "some"], texto: ["normal", "grande", "maior"], contraste: ["normal", "alto"], movimento: ["normal", "menos"], negrito: ["normal", "sim"], leitura: ["normal", "folga"], foco: ["normal", "forte"], semana: ["domingo", "segunda"] };
/** O que está valendo aqui, lido do próprio aparelho: na primeira pintura, o React ainda não sabe. */
const hereNow = () => Object.fromEntries(Object.keys(FITS).map((k) => { let kept = null; try { kept = localStorage.getItem(k); } catch {} return [k, kept || FITS[k][0]]; }));
/** O que a conta guardou e este aparelho ainda não mostra: [[campo, valor]]. Valor que a tela não conhece fica de fora. */
export const lookToApply = (settings, here) => Object.keys(FITS).filter((k) => FITS[k].includes(settings[k]) && settings[k] !== here[k]).map((k) => [k, settings[k]]);

/**
 * Tema, menu, texto, contraste, movimento e o resto da aparência seguem a conta: a escolha vai para a API, e o outro aparelho a aplica ao abrir.
 * O aparelho mantém a cópia dele, para a tela abrir sem piscar. Sem a API, nada muda: vale só o aparelho.
 * show(campo, valor) aplica aqui. Devolve pick(campo, valor, evento): aplica e guarda na conta.
 */
export default function useSharedLook(settings, store, show) {
  const saved = LIVE ? Object.keys(FITS).map((k) => settings[k] ?? "").join("|") : "";
  // Só quando a conta muda: a escolha feita aqui já está na tela antes de a resposta chegar.
  useEffect(() => { if (LIVE) lookToApply(settings, hereNow()).forEach(([k, v]) => show(k, v)); }, [saved]); // eslint-disable-line react-hooks/exhaustive-deps
  return (key, value, event) => { show(key, value, event); if (LIVE) store.save({ [key]: value }); };
}
