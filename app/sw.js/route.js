import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Entrega pwa/worker.js com a versão desta publicação. Arquivo diferente é o que avisa o aparelho de que há atualização. */
export const dynamic = "force-static";
export function GET() {
  const code = readFileSync(join(process.cwd(), "pwa/worker.js"), "utf8").replace("__VERSAO__", process.env.NODE_ENV === "development" ? "dev" : process.env.VERSAO);
  return new Response(code, { headers: { "Content-Type": "text/javascript; charset=utf-8" } });
}
