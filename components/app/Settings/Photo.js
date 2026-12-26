"use client";
/** O cartão da foto, no alto de Dados pessoais. */
import { useEffect, useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Button from "@/components/atoms/Button/Button";
import PhotoSheet from "@/components/organisms/PhotoSheet/PhotoSheet";
import useSettings from "@/hooks/useSettings";
import { notify } from "@/lib/notify";
import { PERSON } from "@/services/settings";
import styles from "./Photo.module.css";

/** Escolher, ajustar e remover. `view` precisa ser desenhado por quem usa. */
export function usePhoto(logo = false) {
  const [settings, , store] = useSettings();
  const [sheet, setSheet] = useState(null);
  const [sure, setSure] = useState(false);
  const { foto, fotoBase, fotoCorte } = settings;

  // A confirmação de remover expira sozinha.
  useEffect(() => {
    if (!sure) return;
    const t = setTimeout(() => setSure(false), 4000);
    return () => clearTimeout(t);
  }, [sure]);

  const remove = () => {
    if (!sure) return setSure(true);
    store.save({ foto: "", fotoBase: null, fotoCorte: null });
    setSure(false);
    notify(logo ? "Logo removida." : "Foto removida.");
  };
  const view = sheet && <PhotoSheet logo={logo} start={sheet === "ajustar" ? { photo: fotoBase, crop: fotoCorte } : null} onClose={() => setSheet(null)}
    onSave={({ photo, crop, image }) => store.save({ foto: image, fotoBase: photo, fotoCorte: crop })} />;
  return { foto, sure, remove, edit: () => setSheet(foto ? "ajustar" : "nova"), change: () => setSheet("nova"), adjust: () => setSheet("ajustar"), view };
}

/** name e text: para a área em que a foto não aparece para as lojas. */
export default function Photo({ name, text }) {
  const [{ apelido, fotoLojas }] = useSettings();
  const { foto, sure, remove, edit, change, adjust, view } = usePhoto();
  return (
    <section className={styles.card} data-item="foto">
      <button type="button" className={styles.face} aria-label={foto ? "Ajustar foto de perfil" : "Adicionar foto de perfil"} onClick={edit}>
        <Avatar name={name || apelido || PERSON} src={foto} />
      </button>
      <div className={styles.text}>
        <h3>Foto de perfil</h3>
        <p>{text || (fotoLojas ? "As lojas em que você reservar veem esta foto." : "As lojas não veem a sua foto. Você pode mudar em Privacidade.")}</p>
      </div>
      <div className={styles.actions}>
        <Button onClick={change}>{foto ? "Trocar foto" : "Adicionar foto"}</Button>
        {foto && <><button type="button" onClick={adjust}>Ajustar</button>
          <button type="button" className={styles.remove} onClick={remove}>{sure ? "Confirmar remoção" : "Remover"}</button></>}
      </div>
      {view}
    </section>
  );
}
