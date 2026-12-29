"use client";
/** Convida uma vez, em cada entrada na conta, a criar o código. Espera a tela ficar livre. */
import { useEffect, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useFreeScreen from "@/hooks/useFreeScreen";
import { askLater, askedLater, canLock, hasCode } from "@/lib/lock";
import { notify } from "@/lib/notify";
import NewCode from "./NewCode";
import styles from "./Lock.module.css";

export default function LockInvite({ area }) {
  const free = useFreeScreen(), [on, setOn] = useState(false);
  useEffect(() => { setOn(canLock() && !hasCode(area) && !askedLater(area)); }, [area]);
  if (!free || !on) return null;
  const end = () => { askLater(area); setOn(false); };
  return (
    <Sheet title="Proteja o seu aplicativo" onClose={end}>
      {(close) => (
        <div className={styles.invite}>
          <p>Crie um código de 4 números. Ele é pedido quando alguém abrir o aplicativo neste aparelho.</p>
          <NewCode area={area} onDone={() => { notify("Código criado."); close(); }} />
          <Button full variant="quiet" onClick={close}>Agora não</Button>
          <p className={styles.note}>Dá para criar, trocar ou desligar em Configurações, Segurança.</p>
        </div>
      )}
    </Sheet>
  );
}
