"use client";
import useAction from "@/hooks/useAction";
import download from "@/lib/download";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";

/** Planilha que pode falhar: só diz "baixada" depois que saiu. save(nome do arquivo, () => texto, ou a promessa dele) */
export default function useExport() {
  const { run, status, problem } = useAction();
  const save = async (name, make) => { if (await run(() => act("exportBills", async () => download(name, await make(), "text/csv;charset=utf-8")))) notify("Planilha baixada."); };
  return { save, status, problem };
}
