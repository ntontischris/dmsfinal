import Link from "next/link";

import type { ManagedWork, WebsiteManage } from "../types";
import { ConsentBlock } from "./q-consent";
import { listHref, parseItem, workRow, type PublishStatus } from "./q-model";
import { QFrame } from "./q-frame";
import {
  BackLink,
  EntryList,
  lastChange,
  ListToolbar,
  NothingYet,
  ShownCard,
} from "./q-shared";
import { WorkForm } from "./q2-form";
import { MediaEditor } from "./q2-media";

// Q2 «Δουλειές και case studies» (prototype `screens/Q2.tsx`): με Συναίνεση δημοσίευσης, εκτός από δική μας παραγωγή.

const FILTERS: readonly {
  key: string | undefined;
  label: string;
  status?: PublishStatus;
}[] = [
  { key: undefined, label: "Όλες" },
  { key: "hidden", label: "Δεν φαίνονται", status: "Δεν φαίνεται" },
  { key: "el", label: "Στα ελληνικά", status: "Φαίνεται στα ελληνικά" },
  { key: "en", label: "Και στα αγγλικά", status: "Φαίνεται και στα αγγλικά" },
];

function FilterChips({ active }: { active?: string }) {
  return (
    <>
      {FILTERS.map((filter) => (
        <Link
          key={filter.label}
          className="chip"
          data-current={filter.key === active}
          href={
            filter.key
              ? `${listHref("work")}?status=${filter.key}`
              : listHref("work")
          }
        >
          {filter.label}
        </Link>
      ))}
    </>
  );
}

function WorkAccess({ work }: { work: ManagedWork }) {
  return (
    <>
      <ShownCard
        kind="work"
        row={workRow(work)}
        lockedText="Ανάβει μόνο με Συναίνεση δημοσίευσης: κατέγραψέ την παρακάτω."
      />
      {work.isOwnProduction ? (
        <p className="note">
          Δική μας παραγωγή: δεν υπάρχει Πελάτης, άρα δεν χρειάζεται Συναίνεση.
        </p>
      ) : (
        <ConsentBlock
          kind="work"
          id={work.id}
          consent={work.consent}
          subject="του πελάτη"
          isWork
        />
      )}
    </>
  );
}

function WorkPage({ work, data }: { work?: ManagedWork; data: WebsiteManage }) {
  return (
    <>
      <BackLink kind="work" />
      <h1>{work ? work.clientName : "Νέα Δουλειά"}</h1>
      {work ? (
        <p className="muted">{lastChange(work)}</p>
      ) : (
        <p className="note">Η νέα Δουλειά ξεκινά κρυφή.</p>
      )}
      <WorkForm work={work} sectors={data.sectors} />
      {work && <MediaEditor workId={work.id} media={work.media} />}
      {work && <WorkAccess work={work} />}
    </>
  );
}

function WorkList({ data, status }: { data: WebsiteManage; status?: string }) {
  const wanted = FILTERS.find((filter) => filter.key === status)?.status;
  const rows = data.works
    .map(workRow)
    .filter((row) => !wanted || row.status === wanted);
  return (
    <>
      <h1>Δουλειές και case studies</h1>
      <p className="muted">
        Μια Δουλειά με εισαγωγή γίνεται case study με δική της σελίδα. Χωρίς
        Συναίνεση του πελάτη δεν ανάβει, εκτός αν είναι δική μας παραγωγή.
      </p>
      <ListToolbar kind="work" newLabel="+ Νέα Δουλειά">
        <FilterChips active={wanted ? status : undefined} />
      </ListToolbar>
      {data.works.length === 0 ? (
        <NothingYet title="Δεν υπάρχουν Δουλειές ακόμα">
          Πρώτο βήμα: πάτα «+ Νέα Δουλειά», βάλε όνομα, εικόνα κάρτας και
          βίντεο. Αν είναι για πελάτη, θα χρειαστεί μετά η Συναίνεσή του.
        </NothingYet>
      ) : rows.length === 0 ? (
        <NothingYet title="Καμία Δουλειά σε αυτή την κατάσταση">
          Δοκίμασε άλλο φίλτρο ή «Όλες».
        </NothingYet>
      ) : (
        <EntryList kind="work" rows={rows} nameLabel="Δουλειά" />
      )}
    </>
  );
}

interface WorkScreenProps {
  item: string | undefined;
  status: string | undefined;
}

export function SpacesWebsiteWork({ item, status }: WorkScreenProps) {
  const param = parseItem(item);
  return (
    <QFrame kind="work" what="οι Δουλειές">
      {(data) => {
        if (param.kind === "new") return <WorkPage data={data} />;
        const open =
          param.kind === "open"
            ? data.works.find((work) => work.id === param.id)
            : undefined;
        if (open) return <WorkPage key={open.id} work={open} data={data} />;
        return <WorkList data={data} status={status} />;
      }}
    </QFrame>
  );
}
