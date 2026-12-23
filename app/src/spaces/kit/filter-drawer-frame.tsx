"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

interface FilterDrawerFrameProps {
  activeCount: number;
  clearHref: string;
  // Το κουμπί κάτω δεξιά, π.χ. «Δείξε 7 Πελάτες».
  showLabel: string;
  children: ReactNode;
}

// Το κουμπί «Φίλτρα» και το συρτάρι από δεξιά. Μένει ανοιχτό όσο διαλέγεις (κάθε επιλογή είναι σύνδεσμος)·
// κλείνει με ×, Escape, κλικ στη σκιά ή «Δείξε …».
export function FilterDrawerFrame({
  activeCount,
  clearHref,
  showLabel,
  children,
}: FilterDrawerFrameProps) {
  const id = useId();
  const [isOpen, setOpen] = useState(false);
  const openRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = () => {
    setOpen(false);
    openRef.current?.focus();
  };

  useEffect(() => {
    if (!isOpen) return;
    closeRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      openRef.current?.focus();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <>
      <button
        ref={openRef}
        type="button"
        className="kit-fd-open"
        aria-expanded={isOpen}
        aria-controls={id}
        data-active={activeCount > 0 ? "true" : undefined}
        onClick={() => setOpen(true)}
      >
        Φίλτρα
        {activeCount > 0 && <span className="kit-fd-count">{activeCount}</span>}
      </button>
      <div className="kit-fd-shade" hidden={!isOpen} onClick={close} />
      <aside
        id={id}
        className="kit-fd-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        data-open={isOpen ? "true" : undefined}
        inert={!isOpen}
      >
        <header className="kit-fd-head">
          <h2 id={`${id}-title`}>
            Φίλτρα<span className="page-head-dot">.</span>
          </h2>
          <button
            ref={closeRef}
            type="button"
            className="kit-fd-close"
            aria-label="Κλείσιμο"
            onClick={close}
          >
            ×
          </button>
        </header>
        <div className="kit-fd-body">{children}</div>
        <footer className="kit-fd-foot">
          {activeCount > 0 && (
            <Link className="kit-fb-clear" href={clearHref} scroll={false}>
              Καθαρισμός
            </Link>
          )}
          <button type="button" className="kit-fd-show" onClick={close}>
            {showLabel}
          </button>
        </footer>
      </aside>
    </>
  );
}
