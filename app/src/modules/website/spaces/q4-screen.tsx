import type { ManagedPerson, WebsiteManage } from "../types";
import { ConsentBlock } from "./q-consent";
import { parseItem, personRow } from "./q-model";
import { QFrame } from "./q-frame";
import {
  BackLink,
  EntryList,
  lastChange,
  ListToolbar,
  NothingYet,
  ShownCard,
} from "./q-shared";
import { TeamCardForm } from "./q4-form";

// Q4 «Ομάδα στην Ιστοσελίδα» (prototype `screens/Q4.tsx`): κάρτες με τη Συναίνεση του ίδιου του ανθρώπου.

function CardPage({
  card,
  data,
}: {
  card?: ManagedPerson;
  data: WebsiteManage;
}) {
  return (
    <>
      <BackLink kind="team" />
      <h1>{card ? card.name : "Νέα κάρτα Ομάδας"}</h1>
      {card ? (
        <p className="muted">{lastChange(card)}</p>
      ) : (
        <p className="note">
          Η νέα κάρτα ξεκινά κρυφή και θέλει τη Συναίνεση του ίδιου του
          ανθρώπου.
        </p>
      )}
      <TeamCardForm card={card} teamUsers={data.teamUsers} />
      {card && (
        <>
          <ShownCard
            kind="team"
            row={personRow(card)}
            lockedText="Ανάβει μόνο με τη Συναίνεση του ίδιου του ανθρώπου."
          />
          <ConsentBlock
            kind="team"
            id={card.id}
            consent={card.consent}
            subject="του ίδιου του ανθρώπου"
          />
        </>
      )}
    </>
  );
}

function CardList({ data }: { data: WebsiteManage }) {
  return (
    <>
      <h1>Ομάδα στην Ιστοσελίδα</h1>
      <p className="muted">
        Κάθε κάρτα φαίνεται μόνο με τη Συναίνεση του ίδιου του ανθρώπου.
      </p>
      <ListToolbar kind="team" newLabel="+ Νέα κάρτα" />
      {data.team.length === 0 ? (
        <NothingYet title="Δεν υπάρχουν κάρτες Ομάδας ακόμα">
          Πρώτο βήμα: πάτα «+ Νέα κάρτα», διάλεξε Χρήστη ομάδας για να
          προσυμπληρωθεί το όνομα και ρώτα τον ίδιο για τη Συναίνεσή του.
        </NothingYet>
      ) : (
        <EntryList
          kind="team"
          rows={data.team.map(personRow)}
          nameLabel="Άνθρωπος"
        />
      )}
    </>
  );
}

export function SpacesWebsiteTeam({ item }: { item: string | undefined }) {
  const param = parseItem(item);
  return (
    <QFrame kind="team" what="η Ομάδα">
      {(data) => {
        if (param.kind === "new") return <CardPage data={data} />;
        const open =
          param.kind === "open"
            ? data.team.find((card) => card.id === param.id)
            : undefined;
        if (open) return <CardPage key={open.id} card={open} data={data} />;
        return <CardList data={data} />;
      }}
    </QFrame>
  );
}
