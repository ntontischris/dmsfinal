"use client";

import {
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";

export interface TabLink {
  id: string;
  label: string;
  href: string;
  count: number | null;
  // Δεν φαίνεται στη σειρά· ανοίγει από σύνδεσμο (π.χ. το «Επεξεργασία» της κεφαλίδας).
  isHidden?: boolean;
}

interface ClientTabsSwitchProps {
  tabs: readonly TabLink[];
  initial: string;
  panels: Readonly<Record<string, ReactNode>>;
  // Η κεφαλίδα και ό,τι μπαίνει πάνω από τις καρτέλες.
  children: ReactNode;
}

// Σύνδεσμος της ίδιας σελίδας που λέει μόνο ?tab=…: η καρτέλα που ανοίγει, αλλιώς null (κανονική πλοήγηση).
function tabOfLink(event: ReactMouseEvent, ids: readonly string[]) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey)
    return null;
  const anchor = (event.target as Element).closest?.("a[href]");
  if (!(anchor instanceof HTMLAnchorElement) || anchor.target) return null;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname !== window.location.pathname) return null;
  const keys = [...url.searchParams.keys()];
  const tab = url.searchParams.get("tab");
  if (tab === null || keys.some((key) => key !== "tab")) return null;
  return ids.includes(tab) ? { tab, url } : null;
}

// Οι καρτέλες της Σελίδας Πελάτη αλλάζουν αμέσως: όλα έχουν ήδη φορτώσει, οπότε το κλικ απλώς δείχνει άλλο πάνελ και
// γράφει το ?tab= στη διεύθυνση (για ανανέωση και κοινοποίηση). Ισχύει για κάθε τέτοιο σύνδεσμο της σελίδας.
export function ClientTabsSwitch({
  tabs,
  initial,
  panels,
  children,
}: ClientTabsSwitchProps) {
  const [current, setCurrent] = useState(initial);
  // Νέα καρτέλα από τον server (π.χ. φίλτρο του «Τι στάλθηκε»): την ακολουθούμε.
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setCurrent(initial);
  }
  const ids = tabs.map((tab) => tab.id);

  const handleClickCapture = (event: ReactMouseEvent) => {
    const hit = tabOfLink(event, ids);
    if (hit === null) return;
    event.preventDefault();
    setCurrent(hit.tab);
    window.history.replaceState(null, "", hit.url);
  };

  return (
    <div className="b2" onClickCapture={handleClickCapture}>
      {children}
      <nav className="tabs b2-tabs" aria-label="Ενότητες Πελάτη">
        {tabs
          .filter((tab) => !tab.isHidden)
          .map((tab) => (
          <a
            key={tab.id}
            className="tab"
            href={tab.href}
            aria-current={tab.id === current ? "page" : undefined}
          >
            {tab.label}
            {tab.count ? (
              <span className="b2-tab-count">{tab.count}</span>
            ) : null}
          </a>
        ))}
      </nav>
      {tabs.map((tab) => (
        <section
          key={tab.id}
          className="ml-box b2-panel"
          aria-label={tab.label}
          hidden={tab.id !== current}
        >
          {panels[tab.id]}
        </section>
      ))}
    </div>
  );
}
