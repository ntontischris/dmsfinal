import type { ManagedSector, WebsiteManage } from "../types";
import { parseItem, sectorRow } from "./q-model";
import { QFrame } from "./q-frame";
import {
  BackLink,
  EntryList,
  lastChange,
  ListToolbar,
  NothingYet,
  ShownCard,
} from "./q-shared";
import { SectorForm } from "./q1-form";

// Q1 «Τομείς» (prototype `screens/Q1.tsx`): οι ενότητες υπηρεσιών της Ιστοσελίδας, με τα Πακέτα και τις Υπηρεσίες τους.

function SectorPage({
  sector,
  data,
}: {
  sector?: ManagedSector;
  data: WebsiteManage;
}) {
  return (
    <>
      <BackLink kind="sector" />
      <h1>{sector ? sector.nameEl : "Νέος Τομέας"}</h1>
      {sector ? (
        <p className="muted">{lastChange(sector)}</p>
      ) : (
        <p className="note">
          Ο νέος Τομέας ξεκινά κρυφός· τον ανάβεις όταν είναι έτοιμος.
        </p>
      )}
      <SectorForm sector={sector} catalogue={data.catalogue} />
      {sector && (
        <ShownCard kind="sector" row={sectorRow(sector)} lockedText="" />
      )}
    </>
  );
}

function SectorList({ data }: { data: WebsiteManage }) {
  return (
    <>
      <h1>Τομείς</h1>
      <p className="muted">
        Οι Τομείς είναι οι ενότητες υπηρεσιών της Ιστοσελίδας. Νέος Τομέας
        ξεκινά κρυφός.
      </p>
      <ListToolbar kind="sector" newLabel="+ Νέος Τομέας" />
      {data.sectors.length === 0 ? (
        <NothingYet title="Δεν υπάρχουν Τομείς ακόμα">
          Πρώτο βήμα: πάτα «+ Νέος Τομέας», γράψε όνομα και εισαγωγή και σύνδεσε
          τα Πακέτα του.
        </NothingYet>
      ) : (
        <EntryList
          kind="sector"
          rows={data.sectors.map(sectorRow)}
          nameLabel="Τομέας"
        />
      )}
    </>
  );
}

export function SpacesWebsiteSectors({ item }: { item: string | undefined }) {
  const param = parseItem(item);
  return (
    <QFrame kind="sector" what="οι Τομείς">
      {(data) => {
        if (param.kind === "new") return <SectorPage data={data} />;
        const open =
          param.kind === "open"
            ? data.sectors.find((sector) => sector.id === param.id)
            : undefined;
        if (open) return <SectorPage key={open.id} sector={open} data={data} />;
        return <SectorList data={data} />;
      }}
    </QFrame>
  );
}
