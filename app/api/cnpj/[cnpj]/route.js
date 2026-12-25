/**
 * Dados públicos de uma empresa, pela BrasilAPI (cadastro da Receita).
 * Passa por aqui para a tela receber só o que usa: sócios, telefones e capital
 * não saem do servidor. Trocar de fornecedor muda só este arquivo.
 */
import { NextResponse } from "next/server";
import { isCnpj, plainCnpj } from "@/lib/validate";

const SOURCE = "https://brasilapi.com.br/api/cnpj/v1/";
const TIMEOUT = 8000;
const DAY = 86400;
const SMALL = new Set(["da", "de", "do", "das", "dos", "e", "em"]);
const KEEP = new Set(["sa", "s/a", "me", "epp", "ii", "iii"]);
const nice = (s) => (s || "").trim().toLowerCase().split(/\s+/).map((w, i) => (KEEP.has(w) ? w.toUpperCase() : i && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");

export async function GET(_, { params }) {
  const cnpj = plainCnpj(params.cnpj);
  if (!isCnpj(cnpj)) return NextResponse.json({ error: "invalido" }, { status: 400 });
  try {
    const res = await fetch(SOURCE + cnpj, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(TIMEOUT), next: { revalidate: DAY } });
    if (res.status === 404) return NextResponse.json({ error: "nao-encontrado" }, { status: 404 });
    if (!res.ok) throw new Error(res.status);
    const d = await res.json();
    return NextResponse.json({
      razao: nice(d.razao_social), fantasia: nice(d.nome_fantasia),
      situacao: (d.descricao_situacao_cadastral || "").toLowerCase(), ativa: d.descricao_situacao_cadastral === "ATIVA",
      atividade: d.cnae_fiscal_descricao || "", matriz: d.identificador_matriz_filial === 1,
      endereco: {
        rua: nice([d.descricao_tipo_de_logradouro, d.logradouro].filter(Boolean).join(" ")), numero: d.numero || "", complemento: nice(d.complemento),
        bairro: nice(d.bairro), cidade: nice(d.municipio), uf: d.uf || "", cep: d.cep || "",
      },
    });
  } catch {
    return NextResponse.json({ error: "fora-do-ar" }, { status: 502 });
  }
}
