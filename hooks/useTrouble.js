"use client";
import { useSyncExternalStore } from "react";
import { getTrouble, subscribe } from "@/services/trouble";

/** Problema simulado que está ligado, ou "". */
export default function useTrouble() { return useSyncExternalStore(subscribe, getTrouble, () => ""); }
