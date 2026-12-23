import Link from "next/link";
import { cache } from "react";

import {
  STATE_LABELS as PRODUCTION_STATE_LABELS,
  listProductions,
  periodLabel,
} from "@/modules/productions";
import { hrefOf } from "@/spaces/data/screens";
import { ErrorNotice } from "@/spaces/screens/shared";

import { withoutClientName } from "./b2-adapter";
import { BoxLinks, Fold } from "./b2-box";
import { ProductionLines, type B2ProductionRow } from "./b2-sections";

// Οι Παραγωγές της B2 φορτώνουν μόνες τους (σε Suspense), για να μην περιμένει η υπόλοιπη σελίδα.

// Η ανάγνωση των Παραγωγών δεν φιλτράρει ανά Πελάτη· κρατάμε του Πελάτη εδώ (λίγες Παραγωγές συνολικά). Μία φορά ανά
// σελίδα (cache): τις δείχνουν και η Επισκόπηση και οι Παραγωγές. Πρώτα οι εφάπαξ, μετά η νεότερη Περίοδος.
const loadRows = cache(
  async (
    clientId: string,
    clientName: string,
  ): Promise<B2ProductionRow[] | null> => {
    const productions = await listProductions({
      state: null,
      internalOnly: false,
    });
    if (!productions.ok) return null;
    return productions.data
      .filter((production) => production.client?.id === clientId)
      .sort((x, y) => {
        if (!x.period || !y.period)
          return Number(x.period !== null) - Number(y.period !== null);
        return y.period.starts.localeCompare(x.period.starts);
      })
      .map((production) => ({
        id: production.id,
        title: withoutClientName(production.title, clientName),
        sub: [
          production.period
            ? `Περίοδος ${periodLabel(production.period.starts)}`
            : "Εφάπαξ",
          production.owner
            ? `Υπεύθυνος: ${production.owner.name}`
            : "Χωρίς υπεύθυνο",
        ].join(" · "),
        state: PRODUCTION_STATE_LABELS[production.state],
        isOpen: production.state === "open",
      }));
  },
);

const Failed = () => <ErrorNotice what="οι Παραγωγές του Πελάτη" />;

interface ClientRef {
  clientId: string;
  clientName: string;
}

export async function ProductionsSection({ clientId, clientName }: ClientRef) {
  const rows = await loadRows(clientId, clientName);
  if (rows === null) return <Failed />;
  const open = rows.filter((row) => row.isOpen);
  const closed = rows.filter((row) => !row.isOpen);
  return (
    <>
      {rows.length === 0 && <p className="muted">Καμία Παραγωγή ακόμα.</p>}
      {open.length > 0 && <ProductionLines rows={open} />}
      <Fold
        label="Ολοκληρωμένες"
        count={closed.length}
        isOpen={open.length === 0}
      >
        <ProductionLines rows={closed} />
      </Fold>
      <BoxLinks>
        <Link href={hrefOf("G1", { client: clientId })}>
          Άνοιγμα στη λίστα Παραγωγών
        </Link>
      </BoxLinks>
    </>
  );
}

const OVERVIEW_MAX = 3;

// Επισκόπηση: μόνο οι ανοιχτές, οι πρώτες τρεις.
export async function RunningProductions({
  clientId,
  clientName,
}: ClientRef) {
  const rows = await loadRows(clientId, clientName);
  if (rows === null) return <Failed />;
  const open = rows.filter((row) => row.isOpen);
  if (open.length === 0) return <p className="muted">Καμία ανοιχτή.</p>;
  return (
    <>
      <ProductionLines rows={open.slice(0, OVERVIEW_MAX)} />
      {open.length > OVERVIEW_MAX && (
        <BoxLinks>
          <Link href={hrefOf("B2", { id: clientId, tab: "productions" })}>
            Και άλλες {open.length - OVERVIEW_MAX}
          </Link>
        </BoxLinks>
      )}
    </>
  );
}
