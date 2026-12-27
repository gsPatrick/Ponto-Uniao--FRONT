"use client";
/** AdminPix: um Pix por pessoa, com quanto, até quando e o que olhar antes. O admin paga no banco e marca aqui. */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Alert, Blank, Filters, Head, List, PickBar, Row, Sum } from "@/components/admin/Kit";
import Problem from "@/components/app/Problem/Problem";
import useAdmin from "@/hooks/useAdmin";
import useExport from "@/hooks/useExport";
import useFilters from "@/hooks/useFilters";
import useLong from "@/hooks/useLong";
import { KINDS, TABS, flagsOf, isLate, kindsOf, pixList, pixSheet, sumPix, tabOf, typeIcon, typeName, whenText } from "@/lib/admin/pix";
import { plural } from "@/lib/company";
import { today } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { onePix, paidNow, paidSheet, pixNow, pixOf, toDo } from "@/services/admin/pix";
import { efiNow } from "@/services/admin/efi";
import PaySheet from "./PaySheet";
import PixSheet from "./PixSheet";
import styles from "./Pix.module.css";

const NONE = { fazer: "Nenhum Pix para fazer. Quando chegar o dia do repasse ou alguém pedir para antecipar, aparece aqui.", falharam: "Nenhum Pix falhou.", feitos: "Os Pix que você marcar como feitos ficam aqui." };
const SAY = { fazer: "Total para enviar", falharam: "Total que voltou", feitos: "Total enviado" };

export default function AdminPix() {
  const pix = useAdmin(pixNow), efi = useAdmin(efiNow), f = useFilters({ tabs: TABS.map(([id]) => id), kinds: KINDS.map(([id]) => id) }), { tab, kind, query } = f, paid = useLong(paidNow, kind, query, tab === "feitos");
  const [picked, setPicked] = useState([]), [paying, setPaying] = useState(null), sheet = useExport();
  const go = (t, k) => { setPicked([]); f.go(t, k); };
  const all = useMemo(() => pix.filter((p) => tabOf(p) === tab), [pix, tab]);
  const near = useMemo(() => pixList(pix, { tab, kind, query }), [pix, tab, kind, query]), list = paid ? paid.itens : near, any = paid ? paid.quantos.todos > 0 : all.length > 0;
  const chosen = list.filter((p) => toDo(p) && picked.includes(p.id)), toggle = (id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  const fees = paid ? paid.taxas : list.reduce((t, p) => t + Math.round(p.fee * 100), 0) / 100, one = f.open && (pix.find((p) => p.id === f.open) ?? onePix(f.open)), his = one && pixOf(one.conta);
  return (
    <>
      <Head title="Pix das pessoas" text="Faça o Pix no seu banco e marque aqui. A pessoa recebe o aviso na hora." />
      <Filters tabs={TABS} tab={tab} onTab={(t) => go(t)} kinds={any ? kindsOf(tab).map(([id, name, test]) => [id, name, paid ? paid.quantos[id] : all.filter(test).length]) : []} kind={kind} onKind={(k) => go(tab, k)} />
      {list.length > 0 && <Sum art={{ fazer: "pix", falharam: "falhou", feitos: "feito" }[tab]} label={SAY[tab]} value={paid ? paid.soma : sumPix(list)} action={{ name: "Baixar planilha", status: sheet.status, onClick: () => sheet.save(`pix-${tab}-${today()}.csv`, async () => pixSheet((paid && await paidSheet(kind, query)) || list)) }}><b>{plural(list.length, "Pix", "Pix")}</b> para {plural(paid ? paid.pessoas : new Set(list.map((p) => p.conta)).size, "pessoa", "pessoas")}{fees > 0 && <>, já sem {brl(fees)} de taxa de antecipação</>}</Sum>}
      {efi.usada && efi.ligado && efi.saida.parada && <div className={styles.stopped}><Alert title="Os Pix pela Efí pararam"><p>{efi.saida.motivo} <Link href="/admin/efi">Ver na Conta Efí</Link></p></Alert></div>}
      <Problem problem={sheet.problem} />
      {list.length || query ? (
        <List label="Lista de Pix" items={list} filters={f} pick={tab === "fazer" ? { can: toDo, ids: picked, set: setPicked } : undefined} row={(p) => (
          <Row key={p.id} name={p.nome} foto={p.foto} badge={typeIcon(p)} text={p.missoes ? `${typeName(p)}, ${plural(p.missoes, "missão", "missões")}` : typeName(p)} flags={flagsOf(p)} mid={p.chave} when={whenText(p)} late={isLate(p)} value={p.total} onOpen={() => f.show(p.id)}
            check={tab !== "fazer" ? undefined : toDo(p) ? { on: picked.includes(p.id), label: `Escolher o Pix de ${p.nome}, ${brl(p.total)}`, onChange: () => toggle(p.id) } : null} />
        )} />
      ) : any ? <Blank action={{ name: "Ver todos", onClick: () => go(tab) }}>Nenhum Pix deste tipo agora.</Blank> : <Blank done={tab === "fazer"}>{NONE[tab]}</Blank>}

      {chosen.length > 0 && <PickBar text={plural(chosen.length, "Pix escolhido", "Pix escolhidos")} value={sumPix(chosen)} action="Marcar como feitos" onClick={() => setPaying(chosen.map((p) => p.id))} />}
      {one && <PixSheet key={one.id} pix={one} history={(his || pix).filter((p) => p.conta === one.conta && p.id !== one.id)} onPay={() => { f.show(null); setPaying([one.id]); }} onOpen={f.show} onClose={() => f.show(null)} />}
      {paying && <PaySheet list={pix.filter((p) => paying.includes(p.id))} onDone={(left) => setPicked(left)} onClose={() => setPaying(null)} />}
    </>
  );
}
