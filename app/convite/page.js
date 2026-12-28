import { Suspense } from "react";
import Invite from "@/components/company/Invite/Invite";
import gate from "@/components/templates/AuthGate/AuthGate.module.css";

export const metadata = { title: "Convite | Ponto União", robots: { index: false }, referrer: "no-referrer" };

// O modo escuro e as escolhas de leitura, antes da primeira pintura, como nas outras telas de acesso.
const look = `try{var t=localStorage.getItem("tema");if(t==="auto")t=matchMedia("(prefers-color-scheme: dark)").matches?"tarde":"encontro";if(t==="tarde"||t==="encontro")document.documentElement.dataset.theme=t;["texto","contraste","movimento","negrito","leitura","foco"].forEach(function(k){var v=localStorage.getItem(k);if(v)document.documentElement.dataset[k]=v})}catch(e){}`;

export default function Page({ searchParams }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: look }} />
      {/* Com a API, espera a resposta com o mesmo fundo de antes da primeira pintura. */}
      <Suspense fallback={<main className={gate.gate} />}><Invite id={String(searchParams.g || "")} /></Suspense>
    </>
  );
}
