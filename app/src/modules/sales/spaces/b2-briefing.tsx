import Link from "next/link";

import { hrefOf } from "@/spaces/data/screens";
import { ErrorNotice } from "@/spaces/screens/shared";

import type { ClientPageCtx } from "./b2-context";

// Ό,τι μένει ορατό κάτω από την κεφαλίδα της Σελίδας Πελάτη: σημειώματα πρόσβασης/διπλού και ό,τι δεν φόρτωσε.

// Πρόσβαση μέσω Ευκαιρίας, σήμα «Πιθανό διπλό» και ό,τι δεν φόρτωσε.
export function ClientNotices({ ctx }: { ctx: ClientPageCtx }) {
  const isDuplicate =
    (ctx.card?.isPossibleDuplicate ?? false) && ctx.caps.canMerge;
  return (
    <>
      {ctx.grantedVia && (
        <p className="note">
          Πρόσβαση μέσω της Ευκαιρίας σου «{ctx.grantedVia.title}» · Υπεύθυνος
          Πελάτη: {ctx.client.managerName ?? "—"}
        </p>
      )}
      {isDuplicate && (
        <p className="note">
          Σήμα «Πιθανό διπλό».{" "}
          <Link href={hrefOf("B6")}>Άνοιγμα στη Συγχώνευση</Link>
        </p>
      )}
      {ctx.data.failed.length > 0 && (
        <ErrorNotice what={ctx.data.failed.join(", ")} />
      )}
    </>
  );
}
