"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { saveSector } from "../actions-content";
import type { ManagedSector, SiteGraphic, WebsiteManage } from "../types";
import { useWebsiteAction } from "./q-action";
import { Field, Pair, SaveBar } from "./q-fields";
import { itemHref } from "./q-model";

// Q1 φόρμα Τομέα: κείμενα στις δύο γλώσσες, γραφικό, και τα Πακέτα/Υπηρεσίες του Καταλόγου που δείχνει η σελίδα του.

const GRAPHICS: readonly { id: SiteGraphic; label: string }[] = [
  { id: "motion", label: "Κίνηση" },
  { id: "play", label: "Αναπαραγωγή" },
  { id: "rec", label: "Εγγραφή" },
  { id: "flash", label: "Φλας" },
  { id: "pattern", label: "Μοτίβο" },
  { id: "write", label: "Γραφή" },
];

const draftOf = (sector?: ManagedSector) => ({
  slug: sector?.slug ?? "",
  nameEl: sector?.nameEl ?? "",
  nameEn: sector?.nameEn ?? "",
  introEl: sector?.introEl ?? "",
  introEn: sector?.introEn ?? "",
  graphic: sector?.graphic ?? ("motion" as SiteGraphic),
  itemIds: sector?.itemIds ?? [],
});

type Draft = ReturnType<typeof draftOf>;

interface SectorFormProps {
  sector?: ManagedSector;
  catalogue: WebsiteManage["catalogue"];
}

export function SectorForm({ sector, catalogue }: SectorFormProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() => draftOf(sector));
  const { isPending, error, notice, run } = useWebsiteAction();
  const set =
    <K extends keyof Draft>(key: K) =>
    (value: Draft[K]) =>
      setDraft((current) => ({ ...current, [key]: value }));
  const toggleItem = (id: string, isOn: boolean) =>
    set("itemIds")(
      isOn ? [...draft.itemIds, id] : draft.itemIds.filter((x) => x !== id),
    );

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    run(() => saveSector({ ...draft, id: sector?.id ?? null }), {
      doneText: "Αποθηκεύτηκε.",
      onDone: ({ id }) => {
        if (!sector) router.replace(itemHref("sector", id));
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} aria-label="Τομέας">
      <section className="card">
        <h2>Κείμενα</h2>
        <Pair
          el={
            <Field
              label="Όνομα (ελληνικά)"
              value={draft.nameEl}
              onChange={set("nameEl")}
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
              hint="Χωρίς αγγλικό όνομα δεν φαίνεται στο /en."
            />
          }
        />
        <Pair
          el={
            <Field
              label="Εισαγωγή (ελληνικά)"
              value={draft.introEl}
              onChange={set("introEl")}
              isArea
              isRequired
              maxLength={600}
            />
          }
          en={
            <Field
              label="Intro (English)"
              value={draft.introEn}
              onChange={set("introEn")}
              isArea
              maxLength={600}
            />
          }
        />
        <Field
          label="Διεύθυνση (slug)"
          value={draft.slug}
          onChange={set("slug")}
          isRequired
          maxLength={80}
          hint="Λατινικά πεζά, αριθμοί και παύλες, π.χ. social-media."
        />
        <label className="q-field">
          <span>Γραφικό</span>
          <select
            className="input"
            value={draft.graphic}
            onChange={(event) => {
              const found = GRAPHICS.find((g) => g.id === event.target.value);
              if (found) set("graphic")(found.id);
            }}
          >
            {GRAPHICS.map((graphic) => (
              <option key={graphic.id} value={graphic.id}>
                {graphic.label}
              </option>
            ))}
          </select>
        </label>
      </section>
      <section className="card">
        <h2>Πακέτα και Υπηρεσίες του Τομέα</h2>
        <p className="q-hint">
          Η σύνδεση αλλάζει εδώ· η σελίδα του Τομέα δείχνει μόνο τα δημόσια
          Πακέτα. Το αν είναι δημόσιο ένα Πακέτο αλλάζει στον Κατάλογο.
        </p>
        {catalogue.length === 0 ? (
          <p className="q-hint">Ο Κατάλογος δεν έχει ενεργά στοιχεία.</p>
        ) : (
          <ul className="q-checks">
            {catalogue.map((item) => (
              <li key={item.id}>
                <label className="q-check">
                  <input
                    type="checkbox"
                    checked={draft.itemIds.includes(item.id)}
                    onChange={(event) =>
                      toggleItem(item.id, event.target.checked)
                    }
                  />
                  <strong>{item.name}</strong>
                  <span className="badge">
                    {item.kind === "package" ? "Πακέτο" : "Υπηρεσία"}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>
      <SaveBar
        isNew={!sector}
        isPending={isPending}
        error={error}
        notice={notice}
      />
    </form>
  );
}
