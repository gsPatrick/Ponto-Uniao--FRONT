"use client";
import Button from "@/components/atoms/Button/Button";
import Lost from "@/components/app/Lost/Lost";

export default function Failed({ reset, inside }) {
  return (
    <Lost inside={inside} title="Algo saiu do lugar." text="A tela não abriu como devia. Tente de novo.">
      <Button onClick={reset}>Tentar de novo</Button>
      <Button variant="secondary" href={inside ? "/autonomo/configuracoes?topico=ajuda" : "/"}>{inside ? "Pedir ajuda" : "Voltar ao início"}</Button>
    </Lost>
  );
}
