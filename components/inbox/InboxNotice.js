"use client";
import { useEffect, useRef } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import shell from "@/components/app/Terms/Terms.module.css";
import styles from "./Inbox.module.css";

/** O aviso ao abrir. A mesma janela dos termos: a marca de um lado, o que muda do outro. */
export default function InboxNotice({ onClose }) {
  const ref = useRef(null), title = useRef(null);
  useEffect(() => { const el = ref.current; if (!el.open) el.showModal(); title.current.focus(); return () => el.close(); }, []);
  return (
    <dialog ref={ref} className={`${shell.root} ${styles.notice}`} aria-labelledby="caixa-aviso" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className={shell.body}>
        <header className={shell.head}>
          <BrandMark state="join" />
          <div><h2 ref={title} id="caixa-aviso" tabIndex={-1}>Esta caixa é provisória</h2><p>O e-mail do Ponto União ainda não está ligado.</p></div>
        </header>
        <div className={shell.side}>
          <div className={shell.main}>
            <ul className={shell.changes}>
              <li><strong>As mensagens ficam aqui</strong>Códigos e avisos não chegam ao seu e-mail de verdade.</li>
              <li><strong>Entre com a senha da sua conta</strong>É a mesma do Ponto União. Você vê só o que é seu.</li>
              <li><strong>Ela vai sair do ar</strong>Quando o e-mail for ligado, tudo passa a chegar no endereço que você cadastrou.</li>
            </ul>
          </div>
          <div className={`${shell.acts} ${styles.one}`}><Button full onClick={onClose}>Entendi</Button></div>
        </div>
      </div>
    </dialog>
  );
}
