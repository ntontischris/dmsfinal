"use client";

import type { ReactNode } from "react";

import type { B2ActivityRow } from "./activity-rows";
import { Fold, Line, Lines, initialsOf } from "./b2-box";

const RECENT_ROWS = 5;

// Οι Δραστηριότητες της Σελίδας Πελάτη ως γραμμές «Χρημάτων»: αρχικά όποιου τη γράφει, είδος ως ετικέτα, κείμενο,
// «πότε · ποιος» αχνά, και «Διόρθωση»/«Διαγραφή» δεξιά. Η φόρμα διόρθωσης ανοίγει κάτω από τη γραμμή.
export function ActivityLines({
  rows,
  editingId,
  renderEdit,
  renderActions,
}: {
  rows: readonly B2ActivityRow[];
  editingId: string | null;
  renderEdit: (row: B2ActivityRow) => ReactNode;
  renderActions: (row: B2ActivityRow) => ReactNode;
}) {
  const lines = (shown: readonly B2ActivityRow[]) => (
    <Lines label="Δραστηριότητες">
      {shown.map((activity) => (
        <Line
          key={activity.id}
          mark={initialsOf(activity.by)}
          tag={activity.kind}
          title={activity.text}
          sub={`${activity.when} · ${activity.by}`}
          quick={activity.canChange ? renderActions(activity) : undefined}
          below={editingId === activity.id ? renderEdit(activity) : undefined}
        />
      ))}
    </Lines>
  );
  const older = rows.slice(RECENT_ROWS);
  return (
    <>
      {lines(rows.slice(0, RECENT_ROWS))}
      <Fold label="Παλιότερες" count={older.length}>
        {lines(older)}
      </Fold>
    </>
  );
}
