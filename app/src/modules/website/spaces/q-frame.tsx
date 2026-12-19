import type { ReactNode } from "react";

import { can, getViewer } from "@/modules/access";
import { ErrorNotice } from "@/spaces/screens/shared";

import { getWebsiteManage } from "../queries";
import type { WebsiteEntryKind, WebsiteManage } from "../types";
import { DeniedNotice, Frame, QTabs } from "./q-shared";

interface QFrameProps {
  kind: WebsiteEntryKind;
  what: string;
  children: (data: WebsiteManage) => ReactNode;
}

// Κοινό πλαίσιο Q1–Q4 (prototype `QFrame`): Δικαίωμα «Διαχειρίζεται Ιστοσελίδα», καρτέλες, σφάλμα ανάγνωσης.
// Η βάση ελέγχει ξανά το Δικαίωμα σε κάθε ανάγνωση και εγγραφή.
export async function QFrame({ kind, what, children }: QFrameProps) {
  const viewer = await getViewer();
  if (!can(viewer, "website.manage"))
    return (
      <Frame>
        <DeniedNotice />
      </Frame>
    );
  const data = await getWebsiteManage();
  return (
    <Frame>
      <QTabs kind={kind} />
      {data === null ? <ErrorNotice what={what} /> : children(data)}
    </Frame>
  );
}
