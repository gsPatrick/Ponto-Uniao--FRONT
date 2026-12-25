import SiteLegal from "@/components/site/SiteLegal/SiteLegal";
import doc from "@/lib/legal/termos";

// Minuta: fora do Google até a revisão do advogado.
export const metadata = { title: "Termos de uso | Ponto União", robots: { index: false } };

export default function Page() {
  return <SiteLegal doc={doc} path="/termos" />;
}
