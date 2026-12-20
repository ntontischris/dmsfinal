"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { saveLogo } from "../actions-content";
import type { ManagedLogo } from "../types";
import { useWebsiteAction } from "./q-action";
import { Field, SaveBar } from "./q-fields";
import { itemHref, suggestDisplayWidth } from "./q-model";
import { UploadField } from "./q-upload";
import { readImageSize } from "./site-upload";

// Q3 φόρμα λογοτύπου: όνομα και εικόνα. Οι διαστάσεις της εικόνας διαβάζονται στον browser και το πλάτος προβολής
// προτείνεται για ίδιο ύψος με τα άλλα λογότυπα. Χωρίς εικόνα φαίνεται ως κείμενο με το όνομα.

interface Draft {
  clientName: string;
  imageKey: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
  displayWidth: string;
}

const draftOf = (logo?: ManagedLogo): Draft => ({
  clientName: logo?.clientName ?? "",
  imageKey: logo?.imageKey ?? null,
  imageWidth: logo?.imageWidth ?? null,
  imageHeight: logo?.imageHeight ?? null,
  displayWidth: logo?.displayWidth ? String(logo.displayWidth) : "",
});

const numberOr = (text: string): number | null => {
  const value = Number.parseInt(text, 10);
  return Number.isFinite(value) ? value : null;
};

export function LogoForm({ logo }: { logo?: ManagedLogo }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() => draftOf(logo));
  const { isPending, error, notice, run, setError } = useWebsiteAction();

  const handleImage = async (key: string, file: File) => {
    const size = await readImageSize(file);
    if (!size) {
      setError(
        "Οι διαστάσεις της εικόνας δεν διαβάστηκαν. Δοκίμασε άλλο αρχείο.",
      );
      return;
    }
    setDraft((current) => ({
      ...current,
      imageKey: key,
      imageWidth: size.width,
      imageHeight: size.height,
      displayWidth: String(suggestDisplayWidth(size.width, size.height)),
    }));
  };
  const clearImage = () =>
    setDraft((current) => ({
      ...current,
      imageKey: null,
      imageWidth: null,
      imageHeight: null,
      displayWidth: "",
    }));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const input = {
      id: logo?.id ?? null,
      clientId: logo?.clientId ?? null,
      clientName: draft.clientName,
      imageKey: draft.imageKey,
      imageWidth: draft.imageWidth,
      imageHeight: draft.imageHeight,
      displayWidth: draft.imageKey ? numberOr(draft.displayWidth) : null,
    };
    run(() => saveLogo(input), {
      doneText: "Αποθηκεύτηκε.",
      onDone: ({ id }) => {
        if (!logo) router.replace(itemHref("logo", id));
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} aria-label="Λογότυπο">
      <section className="card">
        <h2>Λογότυπο</h2>
        <Field
          label="Όνομα πελάτη"
          value={draft.clientName}
          onChange={(value) =>
            setDraft((current) => ({ ...current, clientName: value }))
          }
          isRequired
          maxLength={120}
          hint="Φαίνεται ως κείμενο όταν δεν υπάρχει εικόνα, και ως περιγραφή της εικόνας."
        />
        <UploadField
          label="Εικόνα"
          purpose="image"
          value={draft.imageKey}
          onUploaded={(key, file) => void handleImage(key, file)}
          onClear={clearImage}
          hint="Ίδια εικόνα στις δύο γλώσσες. Προτιμότερο PNG ή WEBP με διάφανο φόντο."
        />
        {draft.imageKey && (
          <Field
            label="Πλάτος προβολής (px)"
            type="number"
            value={draft.displayWidth}
            onChange={(value) =>
              setDraft((current) => ({ ...current, displayWidth: value }))
            }
            isRequired
            hint={`Εικόνα ${draft.imageWidth ?? "?"}×${draft.imageHeight ?? "?"} px. Η πρόταση δίνει ύψος 40 px.`}
          />
        )}
      </section>
      <SaveBar
        isNew={!logo}
        isPending={isPending}
        error={error}
        notice={notice}
      />
    </form>
  );
}
