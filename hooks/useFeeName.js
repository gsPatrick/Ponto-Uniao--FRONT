"use client";
import { useConfig } from "@/services/config";

/** O nome da taxa que vale agora. Só nas telas da empresa. */
export default function useFeeName() { return useConfig().empresa.nomeDaTaxa; }
