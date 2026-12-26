"use client";
import { useSyncExternalStore } from "react";
import { subscribeAdmin } from "@/services/admin/store";

/** Dados do painel, sempre como estão agora: const lista = useAdmin(pixNow). `read` precisa vir de `live`, em services/admin/store.js. */
export default function useAdmin(read) { return useSyncExternalStore(subscribeAdmin, read, read); }
