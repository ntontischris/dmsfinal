"use client";

import type { WebsiteManage } from "../types";
import { Check, Field, Pair } from "./q-fields";
import { UploadField } from "./q-upload";
import type { SetDraft, WorkDraft } from "./q2-draft";

// Οι ενότητες της φόρμας Δουλειάς (prototype `screens/q2-form.tsx`), προσαρμοσμένες στα πεδία της βάσης.

interface SectionProps {
  draft: WorkDraft;
  set: SetDraft;
}

export function WorkTexts({ draft, set }: SectionProps) {
  return (
    <section className="card">
      <h2>Κάρτα και κείμενα</h2>
      <Field
        label="Όνομα πελάτη ή τίτλος"
        value={draft.clientName}
        onChange={set("clientName")}
        isRequired
        maxLength={120}
      />
      <Field
        label="Διεύθυνση (slug)"
        value={draft.slug}
        onChange={set("slug")}
        isRequired
        maxLength={80}
        hint="Λατινικά πεζά, αριθμοί και παύλες, π.χ. kafe-kentro. Είναι η σελίδα του case study."
      />
      <Pair
        el={
          <Field
            label="Κλάδος"
            value={draft.industryEl}
            onChange={set("industryEl")}
            isRequired
            maxLength={60}
          />
        }
        en={
          <Field
            label="Υπηρεσίες"
            value={draft.servicesEl}
            onChange={set("servicesEl")}
            isRequired
            maxLength={80}
          />
        }
      />
      <Pair
        el={
          <Field
            label="Περίληψη (ελληνικά)"
            value={draft.summaryEl}
            onChange={set("summaryEl")}
            isArea
            maxLength={200}
          />
        }
        en={
          <Field
            label="Summary (English)"
            value={draft.summaryEn}
            onChange={set("summaryEn")}
            isArea
            maxLength={200}
            hint="Χωρίς αγγλική περίληψη δεν φαίνεται στο /en."
          />
        }
      />
      <UploadField
        label="Εικόνα κάρτας"
        purpose="image"
        value={draft.cardImageKey}
        onUploaded={(key) => set("cardImageKey")(key)}
      />
      <Field
        label="Περιγραφή εικόνας κάρτας"
        value={draft.cardImageAltEl}
        onChange={set("cardImageAltEl")}
        isRequired
        maxLength={200}
      />
      <Field
        label="Εστίαση εικόνας κάρτας"
        value={draft.cardImagePosition}
        onChange={set("cardImagePosition")}
        hint="Προαιρετικό, σε μορφή «50% 30%»."
      />
      <label className="q-field">
        <span>Πλατφόρμα βίντεο</span>
        <select
          className="input"
          value={draft.videoHost}
          onChange={(event) => {
            const value = event.target.value;
            if (value === "" || value === "vimeo" || value === "youtube")
              set("videoHost")(value);
          }}
        >
          <option value="">Χωρίς βίντεο</option>
          <option value="vimeo">Vimeo</option>
          <option value="youtube">YouTube</option>
        </select>
        <span className="q-hint">Ο player φορτώνει μόνο όταν πατηθεί «▶».</span>
      </label>
      <Field
        label="Σύνδεσμος βίντεο"
        type="url"
        value={draft.videoUrl}
        onChange={set("videoUrl")}
        maxLength={500}
      />
    </section>
  );
}

interface SectorsProps extends SectionProps {
  sectors: WebsiteManage["sectors"];
}

export function SectorsAndFlags({ draft, set, sectors }: SectorsProps) {
  const toggle = (id: string, isOn: boolean) =>
    set("sectorIds")(
      isOn ? [...draft.sectorIds, id] : draft.sectorIds.filter((x) => x !== id),
    );
  return (
    <section className="card">
      <h2>Τομείς και Πελάτης</h2>
      {sectors.length === 0 ? (
        <p className="q-hint">Δεν υπάρχουν Τομείς ακόμα.</p>
      ) : (
        <ul className="q-checks">
          {sectors.map((sector) => (
            <li key={sector.id}>
              <Check
                label={sector.nameEl}
                isChecked={draft.sectorIds.includes(sector.id)}
                onChange={(isOn) => toggle(sector.id, isOn)}
              />
            </li>
          ))}
        </ul>
      )}
      <Check
        label="Δική μας παραγωγή (χωρίς πελάτη): δεν χρειάζεται Συναίνεση"
        isChecked={draft.isOwnProduction}
        onChange={set("isOwnProduction")}
      />
      <Check
        label="Επιλεγμένη στην αρχική"
        isChecked={draft.isFeatured}
        onChange={set("isFeatured")}
      />
      <p className="q-hint">
        Η Δουλειά μπορεί να δείχνει σε Πελάτη μόνο για εσωτερική αναφορά: δεν
        δημοσιεύει τίποτα από τα στοιχεία του.
      </p>
    </section>
  );
}
