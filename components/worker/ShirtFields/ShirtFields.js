"use client";
/** Tamanho e como receber. A mesma escolha na página Camiseta e no primeiro acesso. */
import Link from "next/link";
import Chips from "@/components/molecules/Chips/Chips";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { useConfig } from "@/services/config";
import styles from "@/components/worker/WorkerShirt/WorkerShirt.module.css";

/** Entrega sem endereço não tem para onde ir. */
export const shirtLacks = ({ size, way }, address) => ({ size: !size, home: way === "entrega" && !address });
/** value: { size, way }. link: o caminho para o endereço; no primeiro acesso a pergunta não tem saída, e por isso não há link. */
export default function ShirtFields({ value, onChange, address, tried, link = true }) {
  const { tamanhos, modos, local } = useConfig().camiseta, { size, way } = value, lacks = shirtLacks(value, address);
  return (
    <>
      <div className={`${styles.field} ${styles.sizes}`}><h3>Tamanho</h3><Chips label="Tamanho" options={tamanhos.map((s) => [s, s])} value={size} onChange={(v) => onChange({ ...value, size: v })} />{tried && lacks.size && <p className={styles.bad} role="alert">Escolha um tamanho.</p>}</div>
      <div className={styles.field}><h3>Como prefere receber?</h3><Segmented label="Como receber" options={modos} value={way} onChange={(v) => onChange({ ...value, way: v })} />
        <p className={styles.where}>{way === "retirada" ? local || "O suporte diz onde retirar." : address || (link ? "Você ainda não informou o endereço." : "Você ainda não informou o endereço. Escolha retirar.")} {link && way === "entrega" && <Link href="/autonomo/perfil#dados">{address ? "Mudar endereço" : "Informar endereço"}</Link>}</p></div>
    </>
  );
}
