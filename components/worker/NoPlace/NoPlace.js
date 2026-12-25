import Link from "next/link";
import styles from "./NoPlace.module.css";

/** A distância não aparece em nenhuma missão: diz por quê e onde resolver. */
export default function NoPlace() {
  return <p className={styles.root}>Ainda não achamos o seu endereço no mapa, então as missões aparecem sem distância. <Link href="/autonomo/perfil#dados">Conferir endereço</Link></p>;
}
