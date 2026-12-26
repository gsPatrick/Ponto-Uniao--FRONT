"use client";
/**
 * "Economizar internet" está ligado e a pessoa não está no Wi-Fi? Então a foto espera o toque.
 * O iPhone e boa parte dos computadores não dizem qual é a conexão: neles, ligado vale sempre.
 */
import { useSyncExternalStore } from "react";
import useSettings from "@/hooks/useSettings";
import { onWifi } from "@/lib/connection";

const listen = (fn) => { const c = navigator.connection; c?.addEventListener?.("change", fn); return () => c?.removeEventListener?.("change", fn); };
export default function useSaver() {
  const [settings] = useSettings(), wifi = useSyncExternalStore(listen, () => onWifi(navigator.connection), () => true);
  return !!settings.economia && !wifi;
}
