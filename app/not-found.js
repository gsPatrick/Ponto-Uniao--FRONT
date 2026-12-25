import Button from "@/components/atoms/Button/Button";
import Lost from "@/components/app/Lost/Lost";

export const metadata = { title: "Página não encontrada | Ponto União" };

export default function NotFound() {
  return (
    <Lost title="Esse lugar não existe." text="O endereço pode ter mudado ou ter alguma letra errada.">
      <Button href="/">Voltar ao início</Button>
      <Button variant="secondary" href="/autonomo">Abrir minha área</Button>
    </Lost>
  );
}
