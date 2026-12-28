"use client";
/** Configurações do aplicativo na área do admin. */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { NoticeTiles } from "@/components/app/Settings/Extras";
import Photo from "@/components/app/Settings/Photo";
import Settings from "@/components/app/Settings/Settings";
import useSettings from "@/hooks/useSettings";
import { notify } from "@/lib/notify";
import { VOLUMES } from "@/services/admin/home";
import { resetAdmin } from "@/services/admin/store";
import { resetConfig } from "@/services/config";
import { resetRules } from "@/services/rules";
import { setTrouble } from "@/services/trouble";
import TOPICS from "./topics";

const NOTICES = [
  { id: "dinheiro", name: "Dinheiro", text: "Pix para fazer, recargas e faturas.", sample: "3 antecipações para pagar até hoje, 22h." },
  { id: "cadastros", name: "Cadastros e documentos", text: "Quem espera uma resposta sua para começar.", sample: "6 cadastros novos esperando." },
  { id: "atendimento", name: "Atendimento", text: "Suporte, contestações e dados pessoais.", sample: "Um pedido sobre dados pessoais espera a sua resposta." },
  { id: "operacao", name: "Missões e cursos", text: "Horas em desacordo, faltas e turmas.", sample: "Uma turma terminou. Marque quem veio." },
];
const Notices = () => <NoticeTiles list={NOTICES} />;
function Account() { const [{ nome }] = useSettings(); return <Photo name={nome} text="Aparece só para você, no menu e no Início." />; }
/** Sem rosto ou digital por enquanto, e sem pedidos ao suporte: quem responde o suporte é o admin. */
const TOPS = { conta: Account, avisos: Notices, seguranca: null, ajuda: null };

/** Aqui é só como o aplicativo se comporta para o admin; o que vale para as pessoas e as empresas fica em Sistema. */
const DOOR = { section: "Para todo mundo", href: "/admin/sistema", icon: "filter", name: "Sistema", text: "Taxas, prazos, funções e textos" };

/** Mudou para Sistema: a busca daqui ainda leva até lá. */
const ELSEWHERE = [{ name: "Espaço dos arquivos", words: "gigas gb cloudflare armazenamento documentos fotos anexos limite", where: "Sistema", href: "/admin/sistema?topico=espaco" }];

export default function AdminSettings() {
  const [settings, , store] = useSettings();
  const router = useRouter();
  // O endereço antigo do espaço dos arquivos continua valendo.
  useEffect(() => { if (new URLSearchParams(window.location.search).get("topico") === "espaco") router.replace("/admin/sistema?topico=espaco"); }, [router]);
  const starts = VOLUMES.map((v) => ({ ...v, run: () => { store.save({ volume: v.id, lidos: [] }); router.push("/admin"); } }));
  const reset = () => { store.save({ volume: "comum", lidos: [] }); resetAdmin(); resetRules(); resetConfig(); setTrouble(""); notify("Demonstração reiniciada."); };
  return <Settings topics={TOPICS} tops={TOPS} person={settings.nome} who="Admin" door={DOOR} elsewhere={ELSEWHERE} account="/admin/configuracoes?topico=conta" onDelete={() => {}}
    demo={{ starts, problems: ["sessao", "carregar", "velho"], hint: "Ligue um e feche. A sessão vencida aparece ao salvar o seu nome.", onReset: reset }} />;
}
