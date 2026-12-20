"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { saveTeamCard } from "../actions-content";
import type { ManagedPerson, WebsiteManage } from "../types";
import { useWebsiteAction } from "./q-action";
import { Check, Field, Pair, SaveBar } from "./q-fields";
import { itemHref } from "./q-model";
import { UploadField } from "./q-upload";

// Q4 φόρμα κάρτας Ομάδας: προαιρετική σύνδεση με Χρήστη ομάδας (προσυμπληρώνει μόνο το όνομα), κείμενα, φωτογραφία.

const draftOf = (card?: ManagedPerson) => ({
  userId: card?.userId ?? "",
  name: card?.name ?? "",
  nameEn: card?.nameEn ?? "",
  titleEl: card?.titleEl ?? "",
  titleEn: card?.titleEn ?? "",
  photoKey: card?.photoKey ?? null,
  focus: card?.focus ?? "",
  isWide: card?.isWide ?? false,
});

type Draft = ReturnType<typeof draftOf>;

interface CardFormProps {
  card?: ManagedPerson;
  teamUsers: WebsiteManage["teamUsers"];
}

export function TeamCardForm({ card, teamUsers }: CardFormProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() => draftOf(card));
  const { isPending, error, notice, run, setError } = useWebsiteAction();
  const set =
    <K extends keyof Draft>(key: K) =>
    (value: Draft[K]) =>
      setDraft((current) => ({ ...current, [key]: value }));
  const isInactiveUser =
    draft.userId !== "" && !teamUsers.some((u) => u.userId === draft.userId);

  const pickUser = (userId: string) => {
    const user = teamUsers.find((u) => u.userId === userId);
    setDraft((current) => ({
      ...current,
      userId,
      name: current.name === "" && user ? user.name : current.name,
    }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.photoKey) {
      setError("Ανέβασε φωτογραφία.");
      return;
    }
    const input = {
      ...draft,
      id: card?.id ?? null,
      userId: draft.userId || null,
      focus: draft.focus || null,
    };
    run(() => saveTeamCard(input), {
      doneText: "Αποθηκεύτηκε.",
      onDone: ({ id }) => {
        if (!card) router.replace(itemHref("team", id));
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} aria-label="Κάρτα Ομάδας">
      <section className="card">
        <h2>Κάρτα</h2>
        <label className="q-field">
          <span>Χρήστης ομάδας (προαιρετικό)</span>
          <select
            className="input"
            value={draft.userId}
            onChange={(event) => pickUser(event.target.value)}
          >
            <option value="">Χωρίς σύνδεση</option>
            {isInactiveUser && (
              <option value={draft.userId}>(απενεργοποιημένος)</option>
            )}
            {teamUsers.map((user) => (
              <option key={user.userId} value={user.userId}>
                {user.name}
              </option>
            ))}
          </select>
          <span className="q-hint">
            Η επιλογή προσυμπληρώνει το όνομα. Δεν δημοσιεύει email ή άλλα
            στοιχεία του Χρήστη.
          </span>
        </label>
        <Pair
          el={
            <Field
              label="Όνομα (ελληνικά)"
              value={draft.name}
              onChange={set("name")}
              isRequired
              maxLength={80}
            />
          }
          en={
            <Field
              label="Name (English)"
              value={draft.nameEn}
              onChange={set("nameEn")}
              maxLength={80}
            />
          }
        />
        <Pair
          el={
            <Field
              label="Τίτλος (ελληνικά)"
              value={draft.titleEl}
              onChange={set("titleEl")}
              isRequired
              maxLength={80}
            />
          }
          en={
            <Field
              label="Title (English)"
              value={draft.titleEn}
              onChange={set("titleEn")}
              maxLength={80}
              hint="Χωρίς αγγλικό τίτλο δεν φαίνεται στο /en."
            />
          }
        />
        <UploadField
          label="Φωτογραφία"
          purpose="image"
          value={draft.photoKey}
          onUploaded={(key) => set("photoKey")(key)}
        />
        <Field
          label="Εστίαση φωτογραφίας"
          value={draft.focus}
          onChange={set("focus")}
          hint="Προαιρετικό, σε μορφή «50% 30%» (οριζόντια, κάθετα)."
        />
        <Check
          label="Φαρδιά κάρτα"
          isChecked={draft.isWide}
          onChange={set("isWide")}
        />
      </section>
      <SaveBar
        isNew={!card}
        isPending={isPending}
        error={error}
        notice={notice}
      />
    </form>
  );
}
