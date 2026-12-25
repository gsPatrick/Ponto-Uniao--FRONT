"use client";
import { useSyncExternalStore } from "react";
import { getSnapshot, subscribe } from "@/services/missions";

/** Dados das duas áreas. É null só no servidor; o AppShell espera por eles. */
export default function useDemo() {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
