"use client";
import { createContext, useContext } from "react";

/** As filas de agora, calculadas uma vez na moldura: { fila: { quantos, desde, total, ate, atrasado } }. */
export const Filas = createContext({});
export default function useFilas() { return useContext(Filas); }
