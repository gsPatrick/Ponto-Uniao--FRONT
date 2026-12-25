/** Painel da equipe: fora do site, dos menus, do modo sem internet e da busca. Não se instala como aplicativo. */
export const metadata = { title: "Painel Ponto União", description: "Área da equipe.", robots: { index: false, follow: false, nocache: true }, manifest: null, appleWebApp: null };

/* O script do alto da página ainda não conhece /equipe: aqui a aparência salva entra antes da primeira pintura. */
const LOOK = `try{var t=localStorage.getItem("tema");if(t==="auto")t=matchMedia("(prefers-color-scheme: dark)").matches?"tarde":"encontro";if(t==="tarde"||t==="encontro")document.documentElement.dataset.theme=t;["texto","contraste","movimento"].forEach(function(k){var v=localStorage.getItem(k);if(v)document.documentElement.dataset[k]=v})}catch(e){}`;
export default function TeamLayout({ children }) { return <><script dangerouslySetInnerHTML={{ __html: LOOK }} />{children}</>; }
