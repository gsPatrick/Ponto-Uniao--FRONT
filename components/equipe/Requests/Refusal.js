"use client";
/** O motivo de não aceitar um documento. Erro de envio devolve o que valia antes; suspeita pede nota interna, confirmação e o que fazer com as reservas. */
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Select from "@/components/atoms/Select/Select";
import Bookings from "@/components/equipe/Accounts/Bookings";
import { Effect, Marks, Text } from "@/components/equipe/Kit/Kit";
import { NOTE_MIN, reasonText, REFUSALS } from "@/lib/equipe/refusal";

const Miss = ({ children }) => <p role="alert" style={{ color: "var(--bad)", fontWeight: 600 }}>{children}</p>;
/** reservas: as missões que a pessoa já reservou, ou null quando é uma empresa. */
export default function Refusal({ group, value, onChange, asked, reservas, picked, onPick }) {
  const set = (patch) => onChange({ ...value, ...patch }), read = reasonText(group, value), shop = !reservas;
  return (
    <>
      <Select label="Motivo" options={[["", "Escolha o motivo"], ...REFUSALS[group].map((r) => [r.id, r.name])]} value={value.id} onChange={(id) => set({ id })} />
      {asked && !value.id && <Miss>Escolha o motivo.</Miss>}
      {group === "envio" && <Text label="Quer explicar melhor?" hint={shop ? "A empresa lê junto com o motivo." : "A pessoa lê junto com o motivo."} rows={2} max={300} value={value.more} onChange={(more) => set({ more })} />}
      {read && <Effect title={shop ? "A empresa vai ler" : "A pessoa vai ler"}><p>{read}</p></Effect>}
      {group === "fraude" && (
        <>
          <Text label="O que você viu" hint="Só a equipe lê. Quem enviou nunca vê esta nota." value={value.note} onChange={(note) => set({ note })} />
          {asked && value.note.trim().length < NOTE_MIN && <Miss>Conte o que você viu, com pelo menos {NOTE_MIN} letras.</Miss>}
          {reservas && <Bookings list={reservas} picked={picked} onPick={onPick} />}
          <Marks title="Confirme" error={asked && !value.sure && "Marque para continuar."}><Checkbox checked={value.sure} onChange={(sure) => set({ sure })}>Conferi o arquivo e quero marcar a suspeita</Checkbox></Marks>
        </>
      )}
    </>
  );
}
