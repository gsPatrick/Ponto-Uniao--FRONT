import SiteLegal from "@/components/site/SiteLegal/SiteLegal";

// Minuta: fora do Google até a revisão do advogado.
export const metadata = { title: "Trabalho por conta própria | Ponto União", robots: { index: false } };

export default function Page() {
  return <SiteLegal path="/conta-propria" />;
}
