/** A Comunidade no Início: os pontos da pessoa, o que há de novo e as últimas publicações. Desligada no painel, a tela não monta este bloco. */
import Link from "next/link";
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { ago, pointsText } from "@/lib/community";
import { Total } from "@/components/worker/WorkerCommunity/Point";
import { count } from "@/lib/missions";
import styles from "./Community.module.css";

const HREF = "/autonomo/comunidade";
const news = ({ pontosNovos: p, respostasNovas: r }) => [p > 0 && `${pointsText(p)} desde a última visita`, r > 0 && (r === 1 ? "1 resposta nova" : `${r.toLocaleString("pt-BR")} respostas novas`)].filter(Boolean).join(". ");

function You({ talk }) {
  const fresh = news(talk);
  return (
    <div className={styles.you}>
      <BrandMark state={talk.pontos ? "join" : "empty"} />
      <p><strong>{pointsText(talk.pontos)}</strong> da Comunidade<span>{fresh ? `${fresh}.` : talk.pontos ? "Nada novo desde a última visita." : "Eles chegam quando alguém gosta do que você publica."}</span></p>
    </div>
  );
}
const Invite = () => (
  <div className={styles.you}>
    <BrandMark state="rest" />
    <p><strong>Converse com quem também trabalha por aqui.</strong><span>Tire dúvidas e conte o que funciona. As lojas não veem.</span></p>
    <Button as={Link} variant="secondary" href={HREF}>Conhecer</Button>
  </div>
);

export default function Community({ talk }) {
  const { recentes: posts, dentro, pode } = talk;
  return (
    <section className={styles.root}>
      <div className={styles.head}><h2>Comunidade</h2><Link href={HREF}>Ver a Comunidade</Link></div>
      {dentro ? <You talk={talk} /> : pode === "publicar" && <Invite />}
      {posts.length > 0 ? (
        <ul className={styles.posts}>
          {posts.map((p) => (
            <li key={p.id}><Link href={`${HREF}?publicacao=${encodeURIComponent(p.id)}`}>
              <span className={styles.who}><Avatar name={p.autor.nome} src={p.autor.foto} className={styles.face} /><span><strong>{p.autor.nome}</strong>{ago(p.em)}</span></span>
              <span className={styles.text}>{p.texto}</span>
              {(p.pontos > 0 || p.comentarios > 0) && <span className={styles.count}><Total n={p.pontos} />{p.comentarios > 0 && <span>{count(p.comentarios, "comentário", "comentários")}</span>}</span>}
            </Link></li>
          ))}
        </ul>
      ) : <p className={styles.empty}>{dentro && pode === "publicar" ? "Ninguém publicou nada ainda. A primeira conversa pode ser a sua." : "Ninguém publicou nada ainda. As conversas aparecem aqui."}</p>}
    </section>
  );
}
