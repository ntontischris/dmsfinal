import { describe, expect, it } from "vitest";

import { composeMessage, readContactValues, toWebForm } from "./compose";

const formOf = (entries: ReadonlyArray<[string, string]>): FormData => {
  const form = new FormData();
  entries.forEach(([key, value]) => form.append(key, value));
  return form;
};

describe("φόρμα επικοινωνίας της Ιστοσελίδας", () => {
  it("αντιστοιχίζει τα πεδία του h34 στη φόρμα ενδιαφέροντος", () => {
    const values = readContactValues(
      formOf([
        ["name", "Μαρία Παπαδοπούλου"],
        ["company", "Παράδειγμα Α.Ε."],
        ["email", "maria@example.com"],
        ["service", "Corporate Videos"],
        ["service", "Podcast Production"],
        ["msg", "Θέλουμε ένα βίντεο."],
      ]),
    );
    expect(toWebForm(values)).toEqual({
      contact_name: "Μαρία Παπαδοπούλου",
      contact_email: "maria@example.com",
      name: "Παράδειγμα Α.Ε.",
      message: "Υπηρεσίες: Corporate Videos, Podcast Production\n\nΘέλουμε ένα βίντεο.",
      website: "",
    });
  });

  it("αγνοεί υπηρεσίες που δεν υπάρχουν στη φόρμα", () => {
    const values = readContactValues(formOf([["service", "Κάτι άλλο"]]));
    expect(values.services).toEqual([]);
  });

  it("χωρίς υπηρεσίες το μήνυμα είναι μόνο το κείμενο", () => {
    expect(composeMessage([], "  Γεια σας  ")).toBe("Γεια σας");
  });

  it("κόβει το μήνυμα στους 2000 χαρακτήρες", () => {
    expect(composeMessage(["Corporate Videos"], "α".repeat(3000))).toHaveLength(2000);
  });

  it("κρατά το honeypot όπως ήρθε", () => {
    expect(toWebForm(readContactValues(formOf([["website", "spam"]]))).website).toBe("spam");
  });
});
