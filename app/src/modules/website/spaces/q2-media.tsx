"use client";

import { useState } from "react";

import { setWorkMedia } from "../actions-content";
import type { ManagedWorkMedia } from "../types";
import { useWebsiteAction } from "./q-action";
import { Field } from "./q-fields";
import { moveWithin } from "./q-model";
import { UploadField } from "./q-upload";

// Τα μέσα του case study: gallery (εικόνες) και backstage (εικόνες ή βίντεο με MP4 και poster). Η λίστα αποθηκεύεται
// ολόκληρη με τη σειρά της· ό,τι αφαιρείται το σβήνει ο server από το Storage.

type Section = ManagedWorkMedia["section"];
type Item = Omit<ManagedWorkMedia, "id" | "sortOrder"> & { uid: string };

const itemOf = (media: ManagedWorkMedia): Item => ({
  uid: media.id,
  section: media.section,
  kind: media.kind,
  key: media.key,
  mp4Key: media.mp4Key,
  posterKey: media.posterKey,
  altEl: media.altEl,
});

// Ό,τι στέλνεται στη βάση, χωρίς το τοπικό uid.
const mediaInputOf = (item: Item) => ({
  section: item.section,
  kind: item.kind,
  key: item.key,
  mp4Key: item.mp4Key,
  posterKey: item.posterKey,
  altEl: item.altEl,
});

function MediaRow({
  item,
  onChange,
  onMove,
  onRemove,
}: {
  item: Item;
  onChange: (patch: Partial<Item>) => void;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <li>
      <UploadField
        label={item.kind === "video" ? "Βίντεο (WEBM ή MP4)" : "Εικόνα"}
        purpose={item.kind}
        value={item.key}
        onUploaded={(key) => onChange({ key })}
      />
      {item.kind === "video" && (
        <>
          <UploadField
            label="MP4 (προαιρετικό)"
            purpose="video"
            value={item.mp4Key}
            onUploaded={(key) => onChange({ mp4Key: key })}
            onClear={() => onChange({ mp4Key: null })}
          />
          <UploadField
            label="Poster (προαιρετικό)"
            purpose="image"
            value={item.posterKey}
            onUploaded={(key) => onChange({ posterKey: key })}
            onClear={() => onChange({ posterKey: null })}
          />
        </>
      )}
      <Field
        label="Περιγραφή μέσου"
        value={item.altEl}
        onChange={(altEl) => onChange({ altEl })}
        isRequired
        maxLength={200}
      />
      <span className="q-actions">
        <button
          className="button"
          type="button"
          aria-label="Πάνω"
          onClick={() => onMove(-1)}
        >
          ↑
        </button>
        <button
          className="button"
          type="button"
          aria-label="Κάτω"
          onClick={() => onMove(1)}
        >
          ↓
        </button>
        <button
          className="button"
          type="button"
          data-danger="true"
          onClick={onRemove}
        >
          Αφαίρεση
        </button>
      </span>
    </li>
  );
}

interface MediaEditorProps {
  workId: string;
  media: readonly ManagedWorkMedia[];
}

export function MediaEditor({ workId, media }: MediaEditorProps) {
  const [items, setItems] = useState<Item[]>(() => media.map(itemOf));
  const { isPending, error, notice, run } = useWebsiteAction();
  const patch = (uid: string, change: Partial<Item>) =>
    setItems((current) =>
      current.map((item) => (item.uid === uid ? { ...item, ...change } : item)),
    );
  const add = (section: Section, kind: Item["kind"]) => (key: string) =>
    setItems((current) => [
      ...current,
      {
        uid: crypto.randomUUID(),
        section,
        kind,
        key,
        mp4Key: null,
        posterKey: null,
        altEl: "",
      },
    ]);
  const save = () =>
    run(
      () =>
        setWorkMedia({
          workId,
          media: items.map(mediaInputOf),
        }),
      { doneText: "Τα μέσα αποθηκεύτηκαν." },
    );

  const sectionOf = (section: Section, title: string) => (
    <>
      <h3>{title}</h3>
      <ul className="q-media" aria-label={title}>
        {items
          .filter((item) => item.section === section)
          .map((item) => (
            <MediaRow
              key={item.uid}
              item={item}
              onChange={(change) => patch(item.uid, change)}
              onMove={(step) =>
                setItems((current) => moveWithin(current, item.uid, step))
              }
              onRemove={() =>
                setItems((current) => current.filter((x) => x.uid !== item.uid))
              }
            />
          ))}
      </ul>
    </>
  );

  return (
    <section className="card">
      <h2>Gallery και backstage</h2>
      <p className="q-hint">
        Φαίνονται στη σελίδα του case study. Αποθηκεύονται χωριστά από τα
        κείμενα.
      </p>
      {sectionOf("gallery", "Gallery")}
      <UploadField
        label="Νέα εικόνα στη gallery"
        purpose="image"
        value={null}
        onUploaded={add("gallery", "image")}
      />
      {sectionOf("bts", "Backstage")}
      <UploadField
        label="Νέα εικόνα στο backstage"
        purpose="image"
        value={null}
        onUploaded={add("bts", "image")}
      />
      <UploadField
        label="Νέο βίντεο στο backstage"
        purpose="video"
        value={null}
        onUploaded={add("bts", "video")}
      />
      <div className="btn-row">
        <button
          className="button"
          type="button"
          data-primary="true"
          disabled={isPending}
          onClick={save}
        >
          Αποθήκευση μέσων
        </button>
        {error && (
          <span className="q-error" role="alert">
            {error}
          </span>
        )}
        {notice && !error && (
          <span className="q-hint" role="status">
            {notice}
          </span>
        )}
      </div>
    </section>
  );
}
