"use client";
/** No primeiro acesso, e a cada vez que a pessoa entra na conta, convida a criar o código. Vem antes do guia. Quem monta é a moldura, por wantsCode. */
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useFreeScreen from "@/hooks/useFreeScreen";
import { askLater } from "@/lib/lock";
import { notify } from "@/lib/notify";
import NewCode from "./NewCode";
import styles from "./Lock.module.css";

export default function LockInvite({ area, onDone }) {
  const free = useFreeScreen();
  if (!free) return null;
  const end = () => { askLater(area); onDone(); };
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
