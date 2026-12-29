"use client";
import { useSyncExternalStore } from "react";
import { onWhere, whereState } from "@/lib/where";

/** "on", "off" ou "denied": o aparelho deixa ler a localização? */
const useWhere = () => useSyncExternalStore(onWhere, whereState, () => "off");
export default useWhere;
