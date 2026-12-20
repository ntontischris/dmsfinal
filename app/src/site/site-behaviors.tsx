"use client";

import { useEffect } from "react";

import { startCaseBehaviors, startSiteBehaviors } from "./behaviors";

// Ξεκινά τη συμπεριφορά του h34 πάνω στο HTML που έφτιαξε ο server· δεν αποδίδει τίποτα.
// Οι σελίδες έργων (isCase) έχουν μόνο το main.js του h34.
export function SiteBehaviors({ rootId, isCase = false }: { rootId: string; isCase?: boolean }) {
  useEffect(() => {
    const root = document.getElementById(rootId);
    if (!root) return undefined;
    return isCase ? startCaseBehaviors(root) : startSiteBehaviors(root);
  }, [rootId, isCase]);
  return null;
}
