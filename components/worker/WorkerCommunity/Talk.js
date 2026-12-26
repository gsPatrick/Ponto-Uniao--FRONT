"use client";
/** Talk: o mural das pessoas. Quem ainda não entrou lê; participar pede um perfil, com o que ela escolher mostrar. */
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Blank from "@/components/app/Blank/Blank";
import Chips from "@/components/molecules/Chips/Chips";
import Paged from "@/components/molecules/Paged/Paged";
import badges from "@/components/worker/WorkerProfile/badges";
import { Card } from "@/components/worker/WorkerEarnings/parts";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import { pointsText } from "@/lib/community";
import { role } from "@/lib/missions";
import { mineOf } from "@/lib/worker";
import { useConfig } from "@/services/config";
import { allowed, blockedPeople, mine, personOf, publishLock, visit, waiting, wall } from "@/services/community";
import { pauseOf } from "@/services/missions";
import Post from "./Post";
import PostSheet from "./PostSheet";
import { ComposeSheet, JoinSheet } from "./Forms";
import { AppealSheet, EraseSheet, LeaveSheet, MoreSheet, PersonSheet, ReportSheet, BlockedSheet } from "./Sheets";
import styles from "./Talk.module.css";

const PAGE = 8;
const ALL = ["todas", "Todas"];
const STATE = { analise: "A equipe ainda vai ler. Só você vê.", retirada: "Saiu da Comunidade. Só você vê." };

export default function Talk() {
  const data = useDemo();
  const [s] = useSettings();
  const { comunidade: c } = useConfig();
  const [about, setAbout] = useState(ALL[0]);
  const [sheet, setSheet] = useState(null);
  const can = allowed(s, !!pauseOf(data)), me = mine(s), all = wall(s), wait = waiting(s), blocked = blockedPeople(s);
  const wanted = useSearchParams().get("publicacao");
  useEffect(() => { visit(); }, []); // abrir a Comunidade zera as novidades
  useEffect(() => { if (wanted) setSheet({ id: "ver", post: wanted }); }, [wanted]);
  const close = () => { setSheet(null); if (wanted) window.history.replaceState(null, "", "/autonomo/comunidade"); };
  if (can.pode === "nada") return <Blank title="A Comunidade não está aberta agora" text={can.porque}><Button href="/autonomo/configuracoes?topico=ajuda">Falar com o suporte</Button></Blank>;

  const facts = { funcoes: [...new Set(mineOf(data.missions).filter(({ me: x }) => x.status === "finalizada").map(({ m }) => role(m.role).name))], conquistas: badges(data, s).filter((b) => b.ok && !/pix/i.test(b.name + b.text)).map((b) => b.name) };
  const write = can.pode === "publicar", inside = me.dentro && write, lock = publishLock(data);
  // Quem só lê não abre o que não pode mandar; quem ainda não entrou vê primeiro o que vai aparecer.
  const open = (next) => setSheet(write && !me.dentro ? { id: "entrar" } : next);
  const names = Object.fromEntries(c.assuntos), list = all.filter((p) => about === ALL[0] || p.assunto === about);
  const shown = sheet?.post && all.find((p) => p.id === sheet.post);
  const post = (p) => ({ post: p, subject: names[p.assunto] || "", write, onJoin: write && !me.dentro ? () => open(null) : null, onPerson: () => setSheet({ id: "pessoa", person: p.autor.id }), onMore: () => setSheet({ id: "mais", item: p }) });

  return (
    <div className={styles.screen}>
      <div className={styles.main}>
        {wanted && !all.some((p) => p.id === wanted) && <p className={styles.alert} role="status">Essa publicação não está mais aqui.</p>}
        {can.porque && <p className={styles.alert} role="status">{can.porque}</p>}
        {write && !me.dentro && (
          <section className={styles.join}>
            <h2>{me.perfil ? "Sentimos a sua falta" : "Entre na conversa"}</h2>
            <p>{me.perfil ? "Seu perfil e o que você publicou estão escondidos. Voltar mostra tudo de novo." : "Você escolhe o nome, a foto e o que mais aparece. Dá para sair quando quiser."}</p>
            <Button onClick={() => setSheet({ id: "entrar" })}>{me.perfil ? "Voltar à Comunidade" : "Escolher o que mostrar"}</Button>
          </section>
        )}
        {inside && (lock ? <p className={styles.alert}>{lock}</p> : (
          <button type="button" className={styles.ask} onClick={() => setSheet({ id: "publicar" })}><Avatar name={me.perfil.nome} src={me.foto} /><span>Conte alguma coisa, {me.perfil.nome}</span><Icon name="edit" size={22} /></button>
        ))}
        {wait.length > 0 && (
          <Card title="Só você vê">
            <Paged items={wait} size={3} label="Páginas do que só você vê">{(part) => <ul className={styles.wait}>
              {part.map((i) => (
                <li key={i.id}>
                  <p className={styles.clip}>{i.texto}</p>
                  <p className={styles.note}>{STATE[i.situacao]}{i.motivo && ` Motivo: ${i.motivo}`}{i.contestacao && " Você pediu para a equipe olhar de novo."}</p>
                  <div className={styles.links}>
                    {i.situacao === "retirada" && !i.contestacao && <button type="button" onClick={() => setSheet({ id: "contestar", item: i })}>Pedir para olhar de novo</button>}
                    <button type="button" onClick={() => setSheet({ id: "apagar", item: i })}>Apagar</button>
                  </div>
                </li>
              ))}
            </ul>}</Paged>
          </Card>
        )}
        <Chips label="Assunto" options={[ALL, ...c.assuntos]} value={about} onChange={setAbout} />
        {list.length ? (
          <Paged items={list} size={PAGE} more label="Publicações" reset={about}>{(part) => <ul className={styles.feed}>
            {part.map((p, i) => <li key={p.id} style={{ "--i": Math.min(i, 6) }}><Post {...post(p)} onOpen={() => setSheet({ id: "ver", post: p.id })} /></li>)}
          </ul>}</Paged>
        ) : (
          <Blank soft title={all.length ? "Nada sobre isto ainda" : "Ninguém publicou ainda"} text={write ? "A primeira conversa pode ser a sua." : "Quando alguém publicar, aparece aqui."}>
            {inside && !lock && <Button onClick={() => setSheet({ id: "publicar" })}>Publicar</Button>}
          </Blank>
        )}
      </div>
      <aside className={styles.side} aria-label="Seu perfil e combinados">
        {me.dentro && (
          <Card title="Seu perfil" action={write && <button type="button" onClick={() => setSheet({ id: "entrar" })}>Editar</button>}>
            <button type="button" className={styles.self} onClick={() => setSheet({ id: "pessoa", person: "eu" })}><Avatar name={me.perfil.nome} src={me.foto} /><span><strong>{me.perfil.nome}</strong>Ver como os outros veem</span></button>
            <p className={styles.mine}><BrandMark state={me.total ? "rest" : "empty"} /><span><strong>{pointsText(me.total)}</strong> da Comunidade{!me.perfil.mostra.pontos && ". Só você vê"}</span></p>
            <p className={styles.note}>Eles não mudam a sua Pontuação nem as missões que você vê.</p>
            <div className={styles.links}>
              {blocked.length > 0 && <button type="button" onClick={() => setSheet({ id: "bloqueadas" })}>Pessoas bloqueadas ({blocked.length})</button>}
              <button type="button" onClick={() => setSheet({ id: "sair" })}>Sair da Comunidade</button>
            </div>
          </Card>
        )}
        {c.combinado.length > 0 && <Card title="Combinados"><ul className={styles.deal}>{c.combinado.map((t) => <li key={t}>{t}</li>)}</ul></Card>}
        {!LIVE && <p className={styles.note}>Demonstração: as pessoas são de exemplo, e o que você publica fica só neste aparelho.</p>}
      </aside>

      {sheet?.id === "entrar" && <JoinSheet settings={s} me={me} name={s.apelido || data.worker.name.split(" ")[0]} config={c} onClose={close} />}
      {sheet?.id === "publicar" && <ComposeSheet config={c} onClose={close} />}
      {sheet?.id === "ver" && shown && <PostSheet {...post(shown)} config={c} onPerson={(id) => setSheet({ id: "pessoa", person: id })} onMore={(item) => setSheet({ id: "mais", item })} onClose={close} />}
      {sheet?.id === "pessoa" && <PersonSheet person={personOf(sheet.person, s, facts)} posts={all.filter((p) => p.autor.id === sheet.person)} names={names} onPost={(id) => setSheet({ id: "ver", post: id })} onReport={() => setSheet({ id: "denunciar", item: { id: sheet.person, person: true } })} onBlock={() => setSheet({ id: "mais", item: { id: "", autor: personOf(sheet.person, s, facts) }, block: true })} onClose={close} />}
      {sheet?.id === "mais" && <MoreSheet item={sheet.item} only={sheet.block} onErase={() => setSheet({ id: "apagar", item: sheet.item })} onReport={() => setSheet({ id: "denunciar", item: sheet.item })} onClose={close} />}
      {sheet?.id === "denunciar" && <ReportSheet item={sheet.item} motives={c.motivos} onClose={close} />}
      {sheet?.id === "apagar" && <EraseSheet item={sheet.item} onClose={close} />}
      {sheet?.id === "contestar" && <AppealSheet item={sheet.item} onClose={close} />}
      {sheet?.id === "bloqueadas" && <BlockedSheet people={blocked} onClose={close} />}
      {sheet?.id === "sair" && <LeaveSheet onClose={close} />}
    </div>
  );
}
