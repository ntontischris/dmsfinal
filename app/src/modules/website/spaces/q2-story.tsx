"use client";

import { Check, Field, Pair } from "./q-fields";
import { UploadField } from "./q-upload";
import type { SetDraft, WorkDraft } from "./q2-draft";

// Οι ενότητες case study και reel της φόρμας Δουλειάς.

interface SectionProps {
  draft: WorkDraft;
  set: SetDraft;
}

export function StoryCard({ draft, set }: SectionProps) {
  const isStory = draft.leadEl.trim() !== "";
  return (
    <section className="card">
      <h2>Case study</h2>
      <p className="q-hint">
        Γίνεται case study με δική του σελίδα όταν έχει εισαγωγή· τότε θέλει και
        εξώφυλλο με περιγραφή. Τώρα: {isStory ? "ναι" : "όχι"}.
      </p>
      <Pair
        el={
          <Field
            label="Εισαγωγή (ελληνικά)"
            value={draft.leadEl}
            onChange={set("leadEl")}
            isArea
            maxLength={1200}
          />
        }
        en={
          <Field
            label="Lead (English)"
            value={draft.leadEn}
            onChange={set("leadEn")}
            isArea
            maxLength={1200}
          />
        }
      />
      <Pair
        el={
          <Field
            label="Πρόκληση (ελληνικά)"
            value={draft.briefEl}
            onChange={set("briefEl")}
            isArea
            maxLength={3000}
          />
        }
        en={
          <Field
            label="Challenge (English)"
            value={draft.briefEn}
            onChange={set("briefEn")}
            isArea
            maxLength={3000}
          />
        }
      />
      <Pair
        el={
          <Field
            label="Γύρισμα (ελληνικά)"
            value={draft.shootEl}
            onChange={set("shootEl")}
            isArea
            maxLength={3000}
          />
        }
        en={
          <Field
            label="Shoot (English)"
            value={draft.shootEn}
            onChange={set("shootEn")}
            isArea
            maxLength={3000}
          />
        }
      />
      <Field
        label="Αποτελέσματα"
        value={draft.resultsEl}
        onChange={set("resultsEl")}
        isArea
        hint="Ένα ανά γραμμή, έως 8."
      />
      <Field
        label="Τι κάναμε"
        value={draft.deedsEl}
        onChange={set("deedsEl")}
        isArea
        hint="Ένα ανά γραμμή, έως 12."
      />
      <Field
        label="Σύντομη περιγραφή σελίδας"
        value={draft.descriptionEl}
        onChange={set("descriptionEl")}
        maxLength={300}
      />
      <Field
        label="Ημερομηνία γυρίσματος"
        type="date"
        value={draft.shootDate}
        onChange={set("shootDate")}
      />
      <UploadField
        label="Εξώφυλλο"
        purpose="image"
        value={draft.coverKey}
        onUploaded={(key) => set("coverKey")(key)}
        onClear={() => set("coverKey")(null)}
      />
      <UploadField
        label="Εξώφυλλο κινητού"
        purpose="image"
        value={draft.coverMobileKey}
        onUploaded={(key) => set("coverMobileKey")(key)}
        onClear={() => set("coverMobileKey")(null)}
      />
      <Field
        label="Περιγραφή εξωφύλλου"
        value={draft.coverAltEl}
        onChange={set("coverAltEl")}
        maxLength={200}
      />
      <Field
        label="Λεζάντα εξωφύλλου"
        value={draft.coverCaptionEl}
        onChange={set("coverCaptionEl")}
        maxLength={200}
      />
    </section>
  );
}

export function HeroReel({ draft, set }: SectionProps) {
  return (
    <section className="card">
      <h2>Reel στην αρχική</h2>
      <Check
        label="Στο hero της αρχικής"
        isChecked={draft.isInHero}
        onChange={set("isInHero")}
      />
      <UploadField
        label="Reel MP4"
        purpose="video"
        value={draft.reelMp4Key}
        onUploaded={(key) => set("reelMp4Key")(key)}
        onClear={() => set("reelMp4Key")(null)}
      />
      <UploadField
        label="Reel WEBM (προαιρετικό)"
        purpose="video"
        value={draft.reelWebmKey}
        onUploaded={(key) => set("reelWebmKey")(key)}
        onClear={() => set("reelWebmKey")(null)}
      />
      <UploadField
        label="Poster του reel"
        purpose="image"
        value={draft.reelPosterKey}
        onUploaded={(key) => set("reelPosterKey")(key)}
        onClear={() => set("reelPosterKey")(null)}
      />
      <Pair
        el={
          <Field
            label="Περιγραφή reel"
            value={draft.reelAltEl}
            onChange={set("reelAltEl")}
            maxLength={200}
          />
        }
        en={
          <Field
            label="Λεζάντα reel"
            value={draft.reelCaption}
            onChange={set("reelCaption")}
            maxLength={60}
          />
        }
      />
      <Field
        label="Σειρά στο hero"
        type="number"
        value={draft.heroOrder}
        onChange={set("heroOrder")}
      />
    </section>
  );
}
