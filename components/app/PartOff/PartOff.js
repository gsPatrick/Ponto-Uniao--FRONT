/** Quem abre o endereço de uma parte desligada: o que houve e para onde ir. children: outro caminho, se houver. */
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import Blank from "@/components/app/Blank/Blank";
import { PageHead } from "@/components/app/Page/Page";

export default function PartOff({ title, text = "Esta parte está desligada por enquanto. O que você já fez continua guardado.", back, children }) {
  return (
    <>
      <PageHead title={title} back={back} />
      <Blank title="Esta parte não está disponível agora." text={text}>{children || <Button as={Link} variant="secondary" href={back.href}>{back.name}</Button>}</Blank>
    </>
  );
}
