"use client";

import { useActionState, useEffect, useRef } from "react";

import { ArrowIcon } from "../sections/arrow";
import { STUDIO } from "../sections/nav-links";
import { submitContact, type ContactState } from "./action";
import { CONTACT_SERVICES } from "./compose";

const INITIAL: ContactState = { status: "idle", attempt: 0 };

const THANKS = "Ευχαριστούμε! Λάβαμε το μήνυμά σας και θα σας απαντήσουμε σύντομα.";

const FIELD_HINTS: Readonly<Record<string, string>> = {
  contact_name: "Γράψτε μας το όνομά σας.",
  contact_email: "Ελέγξτε το email σας.",
};

function problemOf(state: ContactState): string | null {
  if (state.status === "invalid") return FIELD_HINTS[state.field ?? ""] ?? "Ελέγξτε τα πεδία της φόρμας.";
  if (state.status === "rate_limited") return "Λάβαμε ήδη αρκετά μηνύματα από εσάς. Δοκιμάστε ξανά σε λίγο.";
  if (state.status === "error") return "Κάτι δεν πήγε καλά και το μήνυμα δεν στάλθηκε. Δοκιμάστε ξανά.";
  return null;
}

function Thanks() {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <p ref={ref} className="form-thanks" role="status" tabIndex={-1}>
      {THANKS}
    </p>
  );
}

// Η φόρμα του h34. Στέλνει με server action, άρα δουλεύει και χωρίς JS· σε σφάλμα τα πεδία μένουν συμπληρωμένα.
export function ContactForm() {
  const [state, action, isPending] = useActionState(submitContact, INITIAL);
  if (state.status === "ok") return <Thanks />;
  const values = state.values;
  const problem = problemOf(state);
  return (
    <form key={state.attempt} className="form rv" data-cue="" action={action} aria-label="Φόρμα επικοινωνίας">
      <div className="row">
        <label>
          Όνομα
          <input name="name" autoComplete="name" placeholder="Πώς σας λένε;" required defaultValue={values?.name} />
        </label>
        <label>
          Εταιρεία
          <input name="company" autoComplete="organization" placeholder="Επωνυμία" defaultValue={values?.company} />
        </label>
      </div>
      <label>
        Email
        <input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@company.gr"
          required
          defaultValue={values?.email}
        />
      </label>
      <fieldset style={{ border: 0, display: "grid", gap: 10 }}>
        <legend style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>Τι θέλετε να φτιάξουμε;</legend>
        <div className="chips">
          {CONTACT_SERVICES.map((service) => (
            <label key={service}>
              <input
                type="checkbox"
                name="service"
                value={service}
                defaultChecked={values?.services.includes(service)}
              />
              <span lang="en">{service}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        Πείτε μας λίγα λόγια
        <textarea name="msg" placeholder="Ποιοι είστε, τι θέλετε να πείτε, σε ποιον;" defaultValue={values?.msg} />
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="form-trap" />
      {problem ? (
        <p className="form-problem" role="alert">
          {problem} Ή γράψτε μας στο <a href={`mailto:${STUDIO.email}`}>{STUDIO.email}</a>.
        </p>
      ) : null}
      <div className="foot">
        <small>
          Ή γράψτε μας στο{" "}
          <a href={`mailto:${STUDIO.email}`} style={{ borderBottom: "1.5px solid var(--peri)" }}>
            {STUDIO.email}
          </a>
        </small>
        <button className="btn btn-cta" type="submit" disabled={isPending} aria-busy={isPending}>
          Ας μιλήσουμε <ArrowIcon />
        </button>
      </div>
    </form>
  );
}
