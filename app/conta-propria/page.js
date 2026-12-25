import SiteLegal from "@/components/site/SiteLegal/SiteLegal";
import doc from "@/lib/legal/contaPropria";

// Minuta: fora do Google até a revisão do advogado.
export const metadata = { title: "Trabalho por conta própria | Ponto União", robots: { index: false } };

export default function Page() {
  return <SiteLegal doc={doc} path="/conta-propria" />;
}
