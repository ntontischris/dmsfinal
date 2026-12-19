"use client";

import { useEffect } from "react";

import { startSiteBehaviors } from "./behaviors";

// Ξεκινά τη συμπεριφορά του h34 πάνω στο HTML που έφτιαξε ο server· δεν αποδίδει τίποτα.
export function SiteBehaviors({ rootId }: { rootId: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    return root ? startSiteBehaviors(root) : undefined;
  }, [rootId]);
  return null;
}
