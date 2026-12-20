"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { saveWork } from "../actions-content";
import type { ManagedWork, WebsiteManage } from "../types";
import { useWebsiteAction } from "./q-action";
import { SaveBar } from "./q-fields";
import { itemHref } from "./q-model";
import {
  draftOfWork,
  inputOfWork,
  type SetDraft,
  type WorkDraft,
} from "./q2-draft";
import { SectorsAndFlags, WorkTexts } from "./q2-sections";
import { HeroReel, StoryCard } from "./q2-story";

// Q2 φόρμα Δουλειάς (prototype `screens/q2-form.tsx`): μία αποθήκευση για κάρτα, κείμενα, case study και reel.
// Τα μέσα (gallery, backstage) έχουν δικό τους κουμπί, κάτω από τη φόρμα.

interface WorkFormProps {
  work?: ManagedWork;
  sectors: WebsiteManage["sectors"];
}

export function WorkForm({ work, sectors }: WorkFormProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<WorkDraft>(() => draftOfWork(work));
  const { isPending, error, notice, run, setError } = useWebsiteAction();
  const set: SetDraft = (key) => (value) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.cardImageKey) {
      setError("Ανέβασε εικόνα κάρτας.");
      return;
    }
    run(() => saveWork(inputOfWork(draft, work)), {
      doneText: "Αποθηκεύτηκε.",
      onDone: ({ id }) => {
        if (!work) router.replace(itemHref("work", id));
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} aria-label="Δουλειά">
      <WorkTexts draft={draft} set={set} />
      <SectorsAndFlags draft={draft} set={set} sectors={sectors} />
      <StoryCard draft={draft} set={set} />
      <HeroReel draft={draft} set={set} />
      <SaveBar
        isNew={!work}
        isPending={isPending}
        error={error}
        notice={notice}
      />
    </form>
  );
}
