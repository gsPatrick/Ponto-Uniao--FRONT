"use client";
/** Manual ou Efí: dois botões grandes acima das abas, com quantas esperam em cada lado. Só aparece quando existem as duas. */
import BrandIcon from "@/components/atoms/BrandIcon/BrandIcon";
import Icon from "@/components/atoms/Icon/Icon";
import { isAuto, topUpTab } from "@/lib/admin/money";
import { plural } from "@/lib/company";
import styles from "./Origin.module.css";

export default function Origin({ all, side, onSide }) {
  const check = all.filter((r) => !isAuto(r) && topUpTab(r) === "conferir").length, open = all.filter((r) => isAuto(r) && topUpTab(r) !== "conferidas").length;
  const options = [
    ["manual", "Manual", check ? `${check.toLocaleString("pt-BR")} para conferir` : "Nada para conferir", <span key="i" className={styles.icon}><Icon name="doc" size={24} /></span>],
    ["efi", "Efí", open ? `${plural(open, "esperando", "esperando")} o Pix` : "Confirma sozinha", <BrandIcon key="i" name="efi" size={48} />],
  ];
  return (
    <div className={styles.root} role="group" aria-label="Como o dinheiro entra">
      {options.map(([id, name, text, icon]) => <button key={id} type="button" aria-pressed={side === id} onClick={() => side !== id && onSide(id)}>{icon}<span><strong>{name}</strong>{text}</span></button>)}
    </div>
  );
}
