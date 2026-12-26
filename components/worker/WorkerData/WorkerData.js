"use client";
/** Documentos e dados do autônomo: monta as listas; o desenho é do DataCenter. */
import DataCenter from "@/components/app/DataCenter/DataCenter";
import { useConfig } from "@/services/config";
import { documentsOf } from "@/components/worker/WorkerProfile/content";
import { mask, pixName } from "@/components/worker/WorkerEarnings/parts";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import download from "@/lib/download";
import contaPropria from "@/lib/legal/contaPropria";
import { LEGAL_VERSION } from "@/lib/legal/meta";
import privacidade from "@/lib/legal/privacidade";
import termos from "@/lib/legal/termos";
import { count, monthKey, monthName, role, shortDate } from "@/lib/missions";
import { acceptance, paper } from "@/lib/papers";
import statement from "@/lib/statement";
import { brl } from "@/lib/themes";
import { isSending, ownCopy, payDay, pixCode, received, settledOnly } from "@/lib/worker";
import { getSnapshot } from "@/services/missions";

const LAST = 3;
const LEGAL = [[termos, "/termos"], [privacidade, "/privacidade"], [contaPropria, "/conta-propria"]];
const SHARES = {
  yes: ["A loja vê", ["Nome e foto", "Nota e missões feitas", "Funções liberadas", "Sua apresentação"]],
  no: ["A loja não vê", ["CPF e documentos", "Telefone, e-mail e endereço", "Chave Pix e ganhos", "Contato de emergência"]],
};

export default function WorkerData() {
  const data = useDemo();
  const [s] = useSettings();
  const { documentos } = useConfig();
  const name = s.apelido || data.worker.name;
  const pixes = received(data);
  const line = (i) => [`${role(i.role).name}, ${i.place}, ${shortDate(i.date)}`, brl(i.pay)];
  // Comprovante e informe, só do que o banco confirmou.
  const sure = settledOnly(pixes);
  const sum = sure.reduce((t, p) => t + p.total, 0);
  const year = sure.map(payDay).sort().at(-1)?.slice(0, 4);
  const mine = sure.filter((p) => payDay(p).startsWith(year));
  const months = [...new Set(mine.map((p) => monthKey(payDay(p))))];
  const yearSum = mine.reduce((t, p) => t + p.total, 0);

  const money = pixes.length ? [
    { id: "extrato", icon: "wallet", name: "Extrato completo", text: `${count(sure.length, "Pix", "Pix")}, ${brl(sum)}`, status: "Atualizado hoje", details: [["Repasses", String(sure.length)], ["Total", brl(sum)]],
      make: () => paper({ kind: "extrato", fields: [["Nome", name], ["Total", brl(sum)]], rows: pixes.map((p) => [`${pixName(p)} de ${shortDate(p.date)}, ${isSending(p) ? "aguardando o envio" : count(p.items.length)}`, brl(p.total)]) }),
      extra: [{ name: "Baixar planilha", onClick: () => download("ponto-uniao-extrato.csv", `\ufeff${statement(sure)}`, "text/csv;charset=utf-8") }] },
    ...(year ? [{ id: `informe-${year}`, icon: "calendar", name: `Informe de ${year}`, text: "Quanto você recebeu em cada mês", details: [["Ano", year], ["Total", brl(yearSum)]],
      make: () => paper({ kind: "informe", data: { ano: year }, fields: [["Nome", name], ["Total do ano", brl(yearSum)]], rows: months.map((m) => [monthName(m), brl(mine.filter((p) => monthKey(payDay(p)) === m).reduce((t, p) => t + p.total, 0))]) }) }] : []),
    ...sure.slice(0, LAST).map((p) => ({ id: `pix-${p.id}`, name: `Comprovante de ${shortDate(p.date)}`, text: `${count(p.items.length)}, ${brl(p.total)}`, status: "Pix enviado", details: [["Data", shortDate(payDay(p))], ["Valor", brl(p.total)], ["Taxa", brl(p.fee)], ...(p.chave ? [["Chave", mask(p.chave)]] : []), ...(pixCode(p) ? [pixCode(p)] : [])],
      make: () => paper({ kind: "pix", when: payDay(p), signed: p.papel, fields: [["Para", name], ["Data", shortDate(payDay(p))], ["Valor", brl(p.total)], ["Taxa", brl(p.fee)], ...(p.chave ? [["Chave", mask(p.chave)]] : []), ...(pixCode(p) ? [pixCode(p)] : [])], rows: p.items.map(line) }) })),
  ] : [];

  const groups = [
    { title: "Enviados por você", items: documentsOf(documentos.autonomo, s.documentos) },
    { title: "Pagamentos", items: money, link: pixes.length > 0 && ["/autonomo/ganhos?aba=extrato", "Ver extrato"], empty: "Depois do primeiro Pix, os comprovantes, o extrato e o informe do ano ficam aqui." },
    { title: "Termos aceitos", items: LEGAL.map(([doc, href]) => ({ id: `aceite-${href.slice(1)}`, icon: "check", name: doc.title, text: `Versão ${LEGAL_VERSION}, aceita no cadastro`, status: "Aceito no cadastro", details: [["Versão", LEGAL_VERSION], ["Conta", name]], make: () => acceptance(doc, name), extra: [{ name: "Ler o texto completo", href }] })) },
  ];
  const has = (id) => !LIVE || ["ok", "analise"].includes(s.documentos[id]);
  const fields = [
    { title: "Quem é você", href: "/autonomo/perfil#dados", items: [
      { name: "Nome", value: name, why: "Aparece para a loja da missão." },
      { name: "CPF", none: "Só no seu documento", why: "Confirma quem você é e evita conta repetida." },
      { name: "Foto de perfil", value: s.foto ? "Adicionada" : "", why: "Ajuda a loja a reconhecer você." },
    ] },
    { title: "Contato", href: "/autonomo/perfil#dados", items: [
      { name: "Celular", value: s.telefone, secret: true, why: "Avisos e suporte." },
      { name: "E-mail", value: s.email, secret: true, why: "Entrar na conta e receber comprovantes." },
      { name: "Endereço", value: s.endereco, secret: true, why: "Calcular a distância das missões." },
      { name: "Contato de emergência", value: [s.contatoNome, s.contatoTelefone].filter(Boolean).join(", "), secret: true, why: "Usado só se algo acontecer com você." },
    ] },
    { title: "Pagamento", href: "/autonomo/ganhos", items: [
      { name: "Chave Pix", value: s.pix, secret: true, why: "Enviar os seus repasses." },
      { name: "Repasses", value: count(pixes.length, "Pix", "Pix"), why: "Guardados para o extrato e o informe do ano." },
      { name: "Gastos anotados", value: count(s.gastos.length, "gasto", "gastos"), why: "Só você vê." },
    ] },
    { title: "Mais protegidos", href: "/autonomo/configuracoes?topico=privacidade", items: [
      { name: "Selfie", value: has("selfie") ? "Guardada" : "", why: "Comparada com o documento. Com reconhecimento facial, a lei trata como dado sensível." },
      { name: "Documento com foto", value: has("identidade") ? "Guardado" : "", why: "Confirma a sua identidade. A loja não vê." },
      { name: "Localização", value: s.localizacao === "uso" ? "Só durante o uso" : "Desligada", why: "Mostra missões perto de você." },
    ] },
  ];
  return <DataCenter name={name} groups={groups} fields={fields} shares={SHARES} settingsHref="/autonomo/configuracoes" backup={() => ({ dados: ownCopy(getSnapshot()) })} />;
}
