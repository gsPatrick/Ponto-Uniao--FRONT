import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** A versão nasce do conteúdo: publicar de novo sem mudança não faz o aplicativo atualizar à toa. */
function version() {
  const hash = createHash("sha1");
  const read = (dir) => readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1)).forEach((f) => {
    if (f.name.startsWith(".")) return;
    const path = join(dir, f.name);
    if (f.isDirectory()) read(path);
    else hash.update(path).update(readFileSync(path));
  });
  ["app", "components", "hooks", "lib", "public", "pwa", "services"].forEach(read);
  hash.update(readFileSync("package.json"));
  return hash.digest("hex").slice(0, 8);
}
const VERSAO = version();
/** Publicado sem API_URL, vale o endereço público da API. Só a demonstração fica sem nenhum. */
const API_URL = process.env.API_URL || (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_API !== "demonstracao" ? "https://eternizagestao-ponto-uniao-api.0yjn0n.easypanel.host" : "");

/** @type {import("next").NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: process.env.STANDALONE === "sim" ? "standalone" : undefined, // só na imagem do Docker
  experimental: { instrumentationHook: true }, // instrumentation.js: avisos com hora marcada
  env: { VERSAO, API_URL },
  // Com API_URL, o site repassa os pedidos: o navegador só conhece um endereço.
  rewrites: async () => (API_URL ? [{ source: "/api/v1/:path*", destination: `${API_URL}/api/v1/:path*` }] : []),
  // Atalhos. Não podem ser páginas em app/app: o build do Next confunde essa pasta com a página inicial.
  redirects: async () => [
    { source: "/app", destination: "/autonomo/baixar", permanent: false },
    { source: "/app/empresa", destination: "/empresa/baixar", permanent: false },
  ],
  generateBuildId: () => VERSAO,
  // O navegador precisa conferir este arquivo sempre: é por ele que a atualização chega.
  headers: async () => [{ source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }] },
    // Os e-mails usam as nossas letras, e o leitor de e-mail é outro endereço.
    { source: "/email/fontes/:path*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }] }],
};
export default nextConfig;
