"use client";

import { useState } from "react";

import { siteMediaUrl } from "../helpers";
import { uploadSiteFile } from "./site-upload";

// Ένα αρχείο του site (εικόνα ή βίντεο): ανεβαίνει μόλις επιλεγεί και η φόρμα κρατά το κλειδί του.
// Η καταχώριση αλλάζει μόνο με την «Αποθήκευση»· το παλιό αρχείο το σβήνει τότε ο server.

const ACCEPT = {
  image: "image/jpeg,image/png,image/webp,image/avif",
  video: "video/mp4,video/webm",
} as const;

interface UploadFieldProps {
  label: string;
  value: string | null;
  purpose: "image" | "video";
  onUploaded: (key: string, file: File) => void;
  onClear?: () => void;
  hint?: string;
}

export function UploadField({
  label,
  value,
  purpose,
  onUploaded,
  onClear,
  hint,
}: UploadFieldProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const url = value ? siteMediaUrl(value) : null;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setIsUploading(true);
    setError(null);
    const outcome = await uploadSiteFile(purpose, file);
    setIsUploading(false);
    if (!outcome.ok) {
      setError(outcome.error);
      return;
    }
    onUploaded(outcome.data, file);
  };

  return (
    <div className="q-field">
      <label className="stack">
        <span>{label}</span>
        <input
          className="input"
          type="file"
          accept={ACCEPT[purpose]}
          disabled={isUploading}
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
      </label>
      {isUploading && <span className="q-hint">Ανεβαίνει…</span>}
      {error && (
        <span className="q-error" role="alert">
          {error}
        </span>
      )}
      {value && purpose === "image" && url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="q-thumb" src={url} alt="" />
      )}
      {value && (
        <span className="q-hint">
          Τώρα: {value}
          {onClear && (
            <>
              {" "}
              <button className="button" type="button" onClick={onClear}>
                Αφαίρεση
              </button>
            </>
          )}
        </span>
      )}
      {hint && <span className="q-hint">{hint}</span>}
    </div>
  );
}
