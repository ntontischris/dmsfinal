import type { ReactNode } from "react";

// Τα πεδία των φορμών Q1–Q4 (prototype `screens/q-fields.tsx`), ελεγχόμενα από το πρόχειρο της φόρμας.
// Ο αστερίσκος μένει έξω από το κείμενο της ετικέτας, για να βρίσκεται το πεδίο με το ακριβές όνομά του.

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  isArea?: boolean;
  isRequired?: boolean;
  hint?: string;
  type?: "text" | "url" | "date" | "number";
  maxLength?: number;
}

export function Field({
  label,
  value,
  onChange,
  isArea = false,
  isRequired = false,
  hint,
  type = "text",
  maxLength,
}: FieldProps) {
  return (
    <label className="q-field">
      <span>{label}</span>
      {isRequired && (
        <span className="q-hint" aria-hidden="true">
          υποχρεωτικό
        </span>
      )}
      {isArea ? (
        <textarea
          className="input"
          value={value}
          required={isRequired}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          className="input"
          type={type}
          value={value}
          required={isRequired}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {hint && <span className="q-hint">{hint}</span>}
    </label>
  );
}

export const Pair = ({ el, en }: { el: ReactNode; en: ReactNode }) => (
  <div className="q-pair">
    <div>{el}</div>
    <div>{en}</div>
  </div>
);

interface CheckProps {
  label: string;
  isChecked: boolean;
  onChange: (isChecked: boolean) => void;
  isDisabled?: boolean;
}

export const Check = ({
  label,
  isChecked,
  onChange,
  isDisabled,
}: CheckProps) => (
  <label className="q-check">
    <input
      type="checkbox"
      checked={isChecked}
      disabled={isDisabled}
      onChange={(event) => onChange(event.target.checked)}
    />
    {label}
  </label>
);

interface SaveBarProps {
  isNew: boolean;
  isPending: boolean;
  error: string | null;
  notice: string | null;
}

// Το κουμπί της φόρμας, με το λάθος της βάσης ή το «αποθηκεύτηκε» δίπλα του.
export function SaveBar({ isNew, isPending, error, notice }: SaveBarProps) {
  return (
    <div className="btn-row">
      <button
        className="button"
        type="submit"
        data-primary="true"
        disabled={isPending}
      >
        {isNew ? "Δημιουργία (θα είναι κρυφή)" : "Αποθήκευση"}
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
  );
}
