"use client";

import { useState, type FormEvent } from "react";

import { Badge, fmtDate } from "@/spaces/screens/shared";

import { getConsentAttachmentLink, recordConsent } from "../actions-entries";
import type {
  ConsentAction,
  ConsentState,
  ConsentSubject,
  WebsiteResult,
} from "../types";
import { useWebsiteAction } from "./q-action";
import { Field } from "./q-fields";
import { athensDay } from "./q-model";
import { uploadSiteFile } from "./site-upload";

// Συναίνεση δημοσίευσης (prototype `screens/q-consent.tsx`): ιστορικό, καταγραφή με πότε/πώς/συνημμένο, ανάκληση.
// Το ιστορικό μόνο μεγαλώνει· η ανάκληση είναι νέα εγγραφή και κατεβάζει αμέσως την καταχώριση.

interface ConsentProps {
  kind: ConsentSubject;
  id: string;
  consent: ConsentState;
  subject: string; // «του πελάτη», «του ίδιου του ανθρώπου»
  isWork?: boolean;
}

function AttachmentLink({ consentId }: { consentId: string }) {
  const { isPending, error, run } = useWebsiteAction();
  const open = () =>
    run(() => getConsentAttachmentLink({ consentId }), {
      onDone: (url) => {
        if (url) window.open(url, "_blank", "noopener");
      },
    });
  return (
    <>
      {" · "}
      <button
        className="button"
        type="button"
        disabled={isPending}
        onClick={open}
      >
        Άνοιγμα συνημμένου
      </button>
      {error && <span className="q-error"> {error}</span>}
    </>
  );
}

function History({ consent }: { consent: ConsentState }) {
  if (consent.history.length === 0)
    return <p className="q-hint">Δεν έχει καταγραφεί ακόμα Συναίνεση.</p>;
  return (
    <ul className="list q-hist" aria-label="Ιστορικό Συναίνεσης">
      {consent.history.map((entry) => (
        <li key={entry.id} data-action={entry.action}>
          <strong>{entry.action === "given" ? "Δόθηκε" : "Ανακλήθηκε"}</strong>{" "}
          {fmtDate(entry.givenOn)}
          {entry.recordedByName && <> · από {entry.recordedByName}</>} · πώς:{" "}
          {entry.how}
          {entry.hasAttachment && <AttachmentLink consentId={entry.id} />}
        </li>
      ))}
    </ul>
  );
}

interface FormProps extends Omit<ConsentProps, "consent"> {
  action: ConsentAction;
  onCancel?: () => void;
}

// Μία φόρμα και για τα δύο: «δόθηκε» (με προαιρετικό συνημμένο) ή «ανακλήθηκε».
function ConsentForm({
  kind,
  id,
  subject,
  isWork,
  action,
  onCancel,
}: FormProps) {
  const [givenOn, setGivenOn] = useState(() => athensDay(new Date()));
  const [how, setHow] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const { isPending, error, run } = useWebsiteAction();
  const isRevoke = action === "revoked";

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    run(async (): Promise<WebsiteResult> => {
      const attachment = file ? await uploadSiteFile("consent", file) : null;
      if (attachment && !attachment.ok)
        return { ok: false, error: attachment.error };
      const attachmentKey = attachment ? attachment.data : null;
      return recordConsent({ kind, id, action, givenOn, how, attachmentKey });
    });
  };

  return (
    <form
      className={isRevoke ? "card q-auto" : "stack"}
      aria-label={isRevoke ? "Ανάκληση Συναίνεσης" : "Καταγραφή Συναίνεσης"}
      onSubmit={handleSubmit}
    >
      <h3>{isRevoke ? "Ανάκληση Συναίνεσης" : "Καταγραφή Συναίνεσης"}</h3>
      {isRevoke && (
        <p>
          Η καταχώριση κατεβαίνει αμέσως από την Ιστοσελίδα και ο διακόπτης
          «Φαίνεται στην Ιστοσελίδα» κλειδώνει μέχρι να καταγραφεί νέα
          Συναίνεση.
        </p>
      )}
      {isRevoke && isWork && (
        <p className="note">
          Το βίντεο υπάρχει ακόμα στο Vimeo/YouTube· κατέβασέ το κι εκεί αν
          χρειάζεται.
        </p>
      )}
      <Field
        label="Ημερομηνία"
        type="date"
        value={givenOn}
        onChange={setGivenOn}
        isRequired
      />
      <Field
        label={isRevoke ? "Πώς ανακλήθηκε" : "Πώς δόθηκε"}
        value={how}
        onChange={setHow}
        isRequired
        maxLength={500}
        hint={
          isRevoke
            ? "π.χ. τηλεφώνημα"
            : `π.χ. email ${subject}, υπογεγραμμένο έντυπο`
        }
      />
      {!isRevoke && (
        <label className="q-field">
          <span>Συνημμένο (προαιρετικό)</span>
          <input
            className="input"
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
          <span className="q-hint">
            PDF ή εικόνα. Μένει ιδιωτικό, δεν δημοσιεύεται.
          </span>
        </label>
      )}
      <div className="btn-row">
        <button
          className="button"
          type="submit"
          data-primary={isRevoke ? undefined : "true"}
          data-danger={isRevoke ? "true" : undefined}
          disabled={isPending}
        >
          {isRevoke ? "Ανάκληση τώρα" : "Καταγραφή Συναίνεσης"}
        </button>
        {onCancel && (
          <button className="button" type="button" onClick={onCancel}>
            Άκυρο
          </button>
        )}
        {error && (
          <span className="q-error" role="alert">
            {error}
          </span>
        )}
      </div>
    </form>
  );
}

export function ConsentBlock(props: ConsentProps) {
  const { consent } = props;
  const [isRevoking, setIsRevoking] = useState(false);
  return (
    <section className="card" aria-label="Συναίνεση δημοσίευσης">
      <div className="card-title">
        <h2>Συναίνεση δημοσίευσης</h2>
        <Badge tone={consent.isGiven ? "strong" : "attention"}>
          {consent.isGiven ? "Δόθηκε" : "Δεν υπάρχει"}
        </Badge>
      </div>
      {!consent.isGiven && (
        <p className="note">
          Χωρίς Συναίνεση σε ισχύ η βάση αρνείται τη δημοσίευση: ο διακόπτης
          «Φαίνεται στην Ιστοσελίδα» μένει κλειδωμένος.
        </p>
      )}
      <History consent={consent} />
      {consent.isGiven && !isRevoking && (
        <button
          className="button"
          type="button"
          data-danger="true"
          onClick={() => setIsRevoking(true)}
        >
          Ανάκληση
        </button>
      )}
      {consent.isGiven && isRevoking && (
        <ConsentForm
          {...props}
          action="revoked"
          onCancel={() => setIsRevoking(false)}
        />
      )}
      {!consent.isGiven && <ConsentForm {...props} action="given" />}
    </section>
  );
}
