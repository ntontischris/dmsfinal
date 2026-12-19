"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { deleteEntry, moveEntry, setShown } from "../actions-entries";
import type { WebsiteEntryKind } from "../types";
import { useWebsiteAction } from "./q-action";

// Οι ενέργειες μιας καταχώρισης (prototype `ShownSwitch`, `OrderButtons`), ζωντανές: κάθε μία είναι ένα RPC και η βάση
// ξαναελέγχει τους κανόνες (Συναίνεση, «κατέβασέ την πρώτα»). Το λάθος φαίνεται δίπλα, δεν χάνεται.

interface EntryRef {
  kind: WebsiteEntryKind;
  id: string;
}

interface SwitchProps extends EntryRef {
  isShown: boolean;
  isConsentMissing: boolean;
}

// Ανάβει μόνο με Συναίνεση δημοσίευσης· χωρίς αυτήν φαίνεται κλειδωμένος με τον λόγο.
export function ShownSwitch({
  kind,
  id,
  isShown,
  isConsentMissing,
}: SwitchProps) {
  const { isPending, error, run } = useWebsiteAction();
  const isLocked = isConsentMissing && !isShown;
  return (
    <span className="q-switch" data-locked={isLocked}>
      <input
        type="checkbox"
        role="switch"
        checked={isShown}
        disabled={isLocked || isPending}
        aria-label="Φαίνεται στην Ιστοσελίδα"
        onChange={(event) => {
          const next = event.target.checked;
          run(() => setShown({ kind, id, isShown: next }));
        }}
      />
      {isLocked ? "Κλειδωμένο: λείπει Συναίνεση" : isShown ? "Ναι" : "Όχι"}
      {error && (
        <span className="q-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}

interface OrderProps extends EntryRef {
  isFirst: boolean;
  isLast: boolean;
}

export function OrderButtons({ kind, id, isFirst, isLast }: OrderProps) {
  const { isPending, error, run } = useWebsiteAction();
  const move = (direction: "up" | "down") =>
    run(() => moveEntry({ kind, id, direction }));
  return (
    <span className="q-order">
      <button
        className="button"
        type="button"
        disabled={isFirst || isPending}
        aria-label="Πάνω"
        onClick={() => move("up")}
      >
        ↑
      </button>
      <button
        className="button"
        type="button"
        disabled={isLast || isPending}
        aria-label="Κάτω"
        onClick={() => move("down")}
      >
        ↓
      </button>
      {error && (
        <span className="q-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}

// Διαγραφή σε δύο βήματα. Η βάση αρνείται όσο φαίνεται στην Ιστοσελίδα.
export function DeleteButton({
  kind,
  id,
  redirectTo,
}: EntryRef & { redirectTo?: string }) {
  const router = useRouter();
  const [isAsking, setIsAsking] = useState(false);
  const { isPending, error, run } = useWebsiteAction();
  if (!isAsking)
    return (
      <button
        className="button"
        type="button"
        data-danger="true"
        onClick={() => setIsAsking(true)}
      >
        Διαγραφή
      </button>
    );
  return (
    <span className="q-actions" role="group" aria-label="Επιβεβαίωση διαγραφής">
      <span className="q-hint">Διαγράφεται οριστικά, με τα αρχεία της.</span>
      <button
        className="button"
        type="button"
        data-danger="true"
        disabled={isPending}
        onClick={() =>
          run(() => deleteEntry({ kind, id }), {
            onDone: () => {
              if (redirectTo) router.push(redirectTo);
            },
          })
        }
      >
        Ναι, διαγραφή
      </button>
      <button
        className="button"
        type="button"
        onClick={() => setIsAsking(false)}
      >
        Άκυρο
      </button>
      {error && (
        <span className="q-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
