/**
 * SiteChoose: qual dos dois aplicativos baixar.
 *
 * Lugar:   /baixar, para onde levam os botões "Baixar o aplicativo" do site.
 * Forma:   dois painéis do mesmo tamanho, sem nenhum marcado antes. O painel
 *          inteiro é o link, e leva à página daquele aplicativo: é lá que o
 *          navegador sabe qual instalar. Link comum, que carrega a página inteira:
 *          sem isso, o iPhone guarda o nome da página de antes.
 * Mobile:  um embaixo do outro, os dois à vista.
 * O do admin não aparece: ele se baixa pelo painel (lib/apps.js).
 */
import Icon from "@/components/atoms/Icon/Icon";
import { APPS } from "@/lib/apps";
import { SITE } from "@/lib/siteTexts";
import styles from "./SiteChoose.module.css";

const { aplicativo: t, botoes } = SITE;

export default function SiteChoose() {
  return (
    <section className={styles.section}>
      <h1 className={styles.title}>{t.escolha}</h1>
      <div className={styles.pair}>
        {["autonomo", "empresa"].map((id, i) => (
          <a key={id} href={APPS[id].path} className={`${styles.card} ${styles[id]}`} style={{ "--i": i }}>
            <img src={`/icones/${id}-192.png`} alt="" width={96} height={96} />
            <span className={styles.words}>
              <strong>{botoes[id]}</strong>
              <span>{t[id]}</span>
            </span>
            <span className={styles.foot}><span>{APPS[id].name}</span><i><Icon name="arrow" size={24} /></i></span>
          </a>
        ))}
      </div>
    </section>
  );
}
