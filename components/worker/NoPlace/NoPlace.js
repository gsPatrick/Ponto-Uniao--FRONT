import Link from "next/link";
import styles from "./NoPlace.module.css";

/** A distância não aparece em nenhuma vaga: diz por quê e onde resolver. */
export default function NoPlace() {
  return <p className={styles.root}>Ainda não achamos o seu endereço no mapa, então as vagas aparecem sem distância. <Link href="/autonomo/perfil#dados">Conferir endereço</Link></p>;
}
