import styles from "./TypeSection.module.css";

const FONTS = {
  encontro: ["Bricolage Grotesque", "Instrument Sans"],
  tarde: ["Rethink Sans", "Rethink Sans"],
};

export default function TypeSection({ theme }) {
  const [display, body] = FONTS[theme];
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>Tipografia</h2>
      <p key={theme} className={styles.sample}>
        {"Tem missão perto de você".split(" ").map((w, i) => (
          <span key={i} style={{ "--d": `${i * 60}ms` }}>{w} </span>
        ))}
      </p>
      <dl className={styles.scale}>
        <div><dt>Destaque<small>{display}, 44 a 108 px</small></dt><dd className={styles.display}>R$ 86,50</dd></div>
        <div><dt>Título<small>{display}, 32 a 56 px</small></dt><dd className={styles.title}>Reposição de gôndola</dd></div>
        <div><dt>Subtítulo<small>{display}, 22 px</small></dt><dd className={styles.sub}>Começa às 14h, perto do metrô</dd></div>
        <div><dt>Texto<small>{body}, 16 px</small></dt><dd>Chegue dez minutos antes e procure o responsável da loja para fazer o check-in.</dd></div>
        <div><dt>Apoio<small>{body}, 14 px, o menor tamanho de leitura</small></dt><dd className={styles.caption}>Cancelamento até 2 horas antes do início.</dd></div>
      </dl>
    </section>
  );
}
