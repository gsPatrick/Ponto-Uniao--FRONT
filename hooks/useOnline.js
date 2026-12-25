"use client";
import { useSyncExternalStore } from "react";

const listen = (fn) => { window.addEventListener("online", fn); window.addEventListener("offline", fn); return () => { window.removeEventListener("online", fn); window.removeEventListener("offline", fn); }; };
export default function useOnline() { return useSyncExternalStore(listen, () => navigator.onLine, () => true); }
