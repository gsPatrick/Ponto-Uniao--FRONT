/**
 * Toda ação que depende de resposta passa por aqui: act("reserve", reserve, id).
 * Devolve o resultado ou lança o erro no formato da API: { code, status, message, wait }.
 * O nome é o da ação, para a demonstração saber qual recusa mostrar.
 */
import { LIVE } from "@/lib/api";
import { collect } from "@/services/live/ligar";
import { trouble } from "@/services/trouble";

const offline = () => Object.assign(new Error("Sem internet. Nada mudou. Tente de novo quando a conexão voltar."), { code: "sem-rede" });

export async function act(name, run, ...args) {
  // Ação da fila vale sem internet; as outras dependem do que os outros fizeram.
  if (!navigator.onLine) { if (run.queued) return run(...args); throw offline(); }
  if (LIVE) return collect(() => run(...args)); // espera também o que a tela mandou e não devolveu
  await trouble(name);
  return run(...args);
}
