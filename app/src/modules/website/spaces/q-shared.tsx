import Link from "next/link";
import type { ReactNode } from "react";

import {
  Badge,
  fmtDate,
  StateNotice,
  type BadgeTone,
} from "@/spaces/screens/shared";

import type { WebsiteEntryKind } from "../types";
import {
  itemHref,
  listHref,
  WEBSITE_TABS,
  type PublishStatus,
  type QRow,
} from "./q-model";
import { DeleteButton, OrderButtons, ShownSwitch } from "./q-row-actions";

import "./q.css";

// Τα κοινά των Q1–Q4 (prototype `screens/q-shared.tsx`): καρτέλες, λίστα με ενέργειες, εργαλειοθήκη, «πίσω».

export const Frame = ({ children }: { children: ReactNode }) => (
  <div data-spaces>{children}</div>
);

export function QTabs({ kind }: { kind: WebsiteEntryKind }) {
  return (
    <nav className="tabs" aria-label="Περιεχόμενο Ιστοσελίδας">
      {WEBSITE_TABS.map((tab) => (
        <Link
          key={tab.kind}
          className="tab"
          href={tab.href}
          aria-current={tab.kind === kind ? "page" : undefined}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

export const DeniedNotice = () => (
  <StateNotice kind="denied" title="Χωρίς δικαίωμα">
    <p>
      Το περιεχόμενο της Ιστοσελίδας το διαχειρίζεται όποιος έχει το Δικαίωμα
      «Διαχειρίζεται Ιστοσελίδα» (στους έτοιμους Ρόλους: Ιδιοκτήτης και
      Διαχείριση).
    </p>
  </StateNotice>
);

const statusTone = (status: PublishStatus): BadgeTone | undefined =>
  status === "Δεν φαίνεται"
    ? "attention"
    : status === "Φαίνεται και στα αγγλικά"
      ? "strong"
      : undefined;

export const StatusBadge = ({ status }: { status: PublishStatus }) => (
  <Badge tone={statusTone(status)}>{status}</Badge>
);

interface ListProps {
  kind: WebsiteEntryKind;
  rows: readonly QRow[];
  nameLabel: string;
}

// Οι γραμμές έρχονται ήδη με τη σειρά της βάσης (sort_order).
export function EntryList({ kind, rows, nameLabel }: ListProps) {
  return (
    <div className="scroll">
      <table className="rtable">
        <thead>
          <tr>
            <th>{nameLabel}</th>
            <th>Κατάσταση</th>
            <th>Τι λείπει</th>
            <th>Σειρά</th>
            <th>Φαίνεται στην Ιστοσελίδα</th>
            <th>Ενέργειες</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.id}>
              <td data-label={nameLabel}>
                <Link href={itemHref(kind, row.id)}>{row.name}</Link>
                <div className="q-hint">{row.sub}</div>
              </td>
              <td data-label="Κατάσταση">
                <StatusBadge status={row.status} />
              </td>
              <td data-label="Τι λείπει">{row.reason}</td>
              <td data-label="Σειρά">
                <OrderButtons
                  kind={kind}
                  id={row.id}
                  isFirst={index === 0}
                  isLast={index === rows.length - 1}
                />
              </td>
              <td data-label="Φαίνεται">
                <ShownSwitch
                  kind={kind}
                  id={row.id}
                  isShown={row.isShown}
                  isConsentMissing={row.isConsentMissing}
                />
              </td>
              <td data-label="Ενέργειες">
                <DeleteButton kind={kind} id={row.id} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface ToolbarProps {
  kind: WebsiteEntryKind;
  newLabel: string;
  children?: ReactNode;
}

export function ListToolbar({ kind, newLabel, children }: ToolbarProps) {
  return (
    <div className="toolbar">
      <div className="grow btn-row">{children}</div>
      <Link className="button" data-primary="true" href={itemHref(kind, "new")}>
        {newLabel}
      </Link>
    </div>
  );
}

export const BackLink = ({ kind }: { kind: WebsiteEntryKind }) => (
  <p>
    <Link href={listHref(kind)}>← Πίσω στη λίστα</Link>
  </p>
);

export const lastChange = (entry: {
  updatedAt: string;
  updatedByName: string | null;
}): string =>
  `Τελευταία αλλαγή: ${fmtDate(entry.updatedAt)}${entry.updatedByName ? `, ${entry.updatedByName}` : ""}`;

export const NothingYet = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <StateNotice kind="empty" title={title}>
    <p>{children}</p>
  </StateNotice>
);

interface ShownCardProps {
  kind: WebsiteEntryKind;
  row: QRow;
  lockedText: string;
}

// «Φαίνεται στην Ιστοσελίδα» στη σελίδα της καταχώρισης, με τον λόγο και τη διαγραφή.
export function ShownCard({ kind, row, lockedText }: ShownCardProps) {
  return (
    <section className="card">
      <div className="card-title">
        <h2>Φαίνεται στην Ιστοσελίδα</h2>
        <StatusBadge status={row.status} />
      </div>
      <ShownSwitch
        kind={kind}
        id={row.id}
        isShown={row.isShown}
        isConsentMissing={row.isConsentMissing}
      />
      <p className="q-hint">
        {row.isConsentMissing ? lockedText : `Τι λείπει: ${row.reason}`}
      </p>
      <p className="q-hint">
        Διαγραφή μόνο όταν δεν φαίνεται: κατέβασέ την πρώτα.
      </p>
      <DeleteButton kind={kind} id={row.id} redirectTo={listHref(kind)} />
    </section>
  );
}
