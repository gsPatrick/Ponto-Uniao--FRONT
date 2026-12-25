import Invite from "@/components/company/Invite/Invite";

export const metadata = { title: "Convite | Ponto União", robots: { index: false }, referrer: "no-referrer" };

// O modo escuro e as escolhas de leitura, antes da primeira pintura, como nas outras telas de acesso.
const look = `try{var t=localStorage.getItem("tema");if(t==="auto")t=matchMedia("(prefers-color-scheme: dark)").matches?"tarde":"encontro";if(t==="tarde"||t==="encontro")document.documentElement.dataset.theme=t;["texto","contraste","movimento"].forEach(function(k){var v=localStorage.getItem(k);if(v)document.documentElement.dataset[k]=v})}catch(e){}`;

export default function Page({ searchParams }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: look }} />
      <Invite id={String(searchParams.g || "")} />
    </>
  );
}
