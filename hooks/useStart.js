"use client";
import { startOf } from "@/lib/admin/start";
import { useContent } from "@/services/admin/conteudos";
import { useRules } from "@/services/rules";
import useSettings from "@/hooks/useSettings";

/** Os Primeiros passos de agora, ou null enquanto os textos do Sistema não chegam. mark(id, on): "está certo". */
export default function useStart() {
  const content = useContent(), { values } = useRules(), [{ conferidos }, save] = useSettings();
  const ready = !content.whole || !!content.whole("empresa");
  return { list: ready ? startOf(content.value, values, conferidos) : null, mark: (id, on = true) => save("conferidos", on ? [...new Set([...conferidos, id])] : conferidos.filter((x) => x !== id)) };
}
