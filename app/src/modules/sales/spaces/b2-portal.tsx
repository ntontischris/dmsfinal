import Link from "next/link";

import { listClientUsers, listInvitations } from "@/modules/access";
import { hrefOf } from "@/spaces/data/screens";
import { Badge } from "@/spaces/screens/shared";

import { portalStateOf } from "./b2-numbers";

// Ο Πελάτης στο portal: «Ενεργός» όταν έχει μπει, «Προσκλήθηκε» όσο περιμένει, αλλιώς το κουμπί της πρόσκλησης
// (ανοίγει την Επεξεργασία, όπου είναι η πρόσκληση). Αν δεν διαβάζεται, δεν δείχνει τίποτα.
export async function PortalStatus({ clientId }: { clientId: string }) {
  const [users, invitations] = await Promise.all([
    listClientUsers(clientId),
    listInvitations(clientId),
  ]);
  if (!users.ok || !invitations.ok) return null;
  const state = portalStateOf(users.data.length, invitations.data);
  if (state === "active") return <Badge tone="ok">Ενεργός στο portal</Badge>;
  if (state === "invited")
    return <Badge tone="waiting">Προσκλήθηκε στο portal</Badge>;
  return (
    <Link
      className="b2-portal-invite"
      href={hrefOf("B2", { id: clientId, tab: "details" })}
    >
      Πρόσκληση στο portal
    </Link>
  );
}
