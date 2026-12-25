/** Endereço de um CEP: ViaCEP e, se ele falhar, BrasilAPI. A tela recebe sempre o mesmo formato. */
import { NextResponse } from "next/server";

const TIMEOUT = 4000;
const DAY = 86400;
const get = (url) => fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(TIMEOUT), next: { revalidate: DAY } });

/** Cada fonte devolve o endereço, null se o CEP não existe, ou lança erro se está fora do ar. */
const SOURCES = [
  async (cep) => {
    const res = await get(`https://viacep.com.br/ws/${cep}/json/`);
    if (!res.ok) throw new Error(res.status);
    const d = await res.json();
    return d.erro ? null : { rua: d.logradouro, bairro: d.bairro, cidade: d.localidade, uf: d.uf };
  },
  async (cep) => {
    const res = await get(`https://brasilapi.com.br/api/cep/v1/${cep}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(res.status);
    const d = await res.json();
    return { rua: d.street, bairro: d.neighborhood, cidade: d.city, uf: d.state };
  },
];

export async function GET(_, { params }) {
  if (!/^\d{8}$/.test(params.cep)) return NextResponse.json({ error: "invalido" }, { status: 400 });
  for (const source of SOURCES) {
    try {
      const found = await source(params.cep);
      if (!found) return NextResponse.json({ error: "nao-encontrado" }, { status: 404 });
      return NextResponse.json({ rua: found.rua || "", bairro: found.bairro || "", cidade: found.cidade || "", uf: found.uf || "" });
    } catch {}
  }
  return NextResponse.json({ error: "fora-do-ar" }, { status: 502 });
}
