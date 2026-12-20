import { describe, expect, it } from "vitest";

import type { ManagedLogo, ManagedPerson, ManagedSector } from "../types";
import {
  athensDay,
  itemHref,
  joinLines,
  linesOf,
  moveWithin,
  logoRow,
  parseItem,
  personRow,
  reasonOf,
  sectorRow,
  sitePurposeOf,
  statusOf,
  suggestDisplayWidth,
} from "./q-model";

const ID = "11111111-2222-4333-8444-555555555555";
const entry = {
  id: ID,
  isShown: true,
  sortOrder: 1,
  updatedAt: "2026-01-10T10:00:00Z",
  updatedByName: "Ελένη Παράδειγμα",
};
const noConsent = { isGiven: false, history: [] };
const given = { isGiven: true, history: [] };

const sector = (over: Partial<ManagedSector> = {}): ManagedSector => ({
  ...entry,
  slug: "social-media",
  nameEl: "Social media",
  nameEn: "Social media",
  introEl: "Περιεχόμενο για τα κανάλια σας.",
  introEn: "Content for your channels.",
  graphic: "motion",
  itemIds: [],
  ...over,
});

const logo = (over: Partial<ManagedLogo> = {}): ManagedLogo => ({
  ...entry,
  clientName: "Καφέ Παράδειγμα",
  clientId: null,
  imageKey: null,
  imageWidth: null,
  imageHeight: null,
  displayWidth: null,
  consent: given,
  ...over,
});

const person = (over: Partial<ManagedPerson> = {}): ManagedPerson => ({
  ...entry,
  userId: null,
  name: "Μαρία Δοκιμή",
  nameEn: null,
  titleEl: "Μοντέρ",
  titleEn: "Editor",
  photoKey: `img/${ID}.jpg`,
  focus: null,
  isWide: false,
  consent: given,
  ...over,
});

describe("statusOf και reasonOf", () => {
  it("κρυφή καταχώριση δεν φαίνεται, με τον λόγο", () => {
    const row = sectorRow(sector({ isShown: false }));
    expect(row.status).toBe("Δεν φαίνεται");
    expect(row.reason).toBe("κρυφή");
  });

  it("χωρίς αγγλικό φαίνεται μόνο στα ελληνικά", () => {
    const row = sectorRow(sector({ introEn: null }));
    expect(row.status).toBe("Φαίνεται στα ελληνικά");
    expect(row.reason).toBe("στα αγγλικά: χωρίς αγγλικό");
  });

  it("όλα έτοιμα: φαίνεται και στα αγγλικά", () => {
    expect(sectorRow(sector()).status).toBe("Φαίνεται και στα αγγλικά");
    expect(
      reasonOf({ isShown: true, isConsentMissing: false, hasEn: true }),
    ).toBe("τίποτα δεν λείπει");
  });

  it("λογότυπο χωρίς Συναίνεση δεν φαίνεται, ούτε αναμμένο", () => {
    const row = logoRow(logo({ consent: noConsent }));
    expect(row.isConsentMissing).toBe(true);
    expect(row.status).toBe("Δεν φαίνεται");
    expect(row.reason).toBe("χωρίς Συναίνεση");
  });

  it("το λογότυπο είναι ίδιο και στις δύο γλώσσες", () => {
    expect(logoRow(logo()).status).toBe("Φαίνεται και στα αγγλικά");
  });

  it("κάρτα Ομάδας χωρίς αγγλικό τίτλο μένει στα ελληνικά", () => {
    expect(personRow(person({ titleEn: null })).status).toBe(
      "Φαίνεται στα ελληνικά",
    );
    expect(
      statusOf({ isShown: false, isConsentMissing: true, hasEn: false }),
    ).toBe("Δεν φαίνεται");
  });
});

describe("parseItem και itemHref", () => {
  it("διαβάζει «new», id ή τίποτα", () => {
    expect(parseItem("new")).toEqual({ kind: "new" });
    expect(parseItem(ID)).toEqual({ kind: "open", id: ID });
    expect(parseItem("κάτι")).toEqual({ kind: "list" });
    expect(parseItem(undefined)).toEqual({ kind: "list" });
  });

  it("φτιάχνει τη διεύθυνση της καταχώρισης", () => {
    expect(itemHref("work", ID)).toBe(`/app/website/work?item=${ID}`);
    expect(itemHref("logo", "new")).toBe("/app/website/logos?item=new");
  });
});

describe("πεδία", () => {
  it("μία γραμμή = ένα στοιχείο, χωρίς κενές", () => {
    expect(linesOf(" πρώτο \n\n δεύτερο ")).toEqual(["πρώτο", "δεύτερο"]);
    expect(joinLines(["α", "β"])).toBe("α\nβ");
    expect(joinLines(null)).toBe("");
  });

  it("η μέρα στην Αθήνα, όχι σε UTC", () => {
    expect(athensDay(new Date("2030-03-04T22:30:00Z"))).toBe("2030-03-05");
  });

  it("πλάτος προβολής για ίδιο ύψος, μέσα στα όρια", () => {
    expect(suggestDisplayWidth(400, 100)).toBe(160);
    expect(suggestDisplayWidth(100000, 1)).toBe(1000);
    expect(suggestDisplayWidth(1, 1000)).toBe(1);
  });

  it("άδεια ανεβάσματος από τον τύπο αρχείου", () => {
    expect(sitePurposeOf("image/png")).toBe("image");
    expect(sitePurposeOf("video/mp4")).toBe("video");
    expect(sitePurposeOf("application/pdf")).toBeNull();
  });
});

describe("moveWithin", () => {
  const items = [
    { uid: "g1", section: "gallery" },
    { uid: "b1", section: "bts" },
    { uid: "g2", section: "gallery" },
  ];
  const order = (list: readonly { uid: string }[]) => list.map((i) => i.uid);

  it("αλλάζει θέση με τον γείτονα της ίδιας ενότητας", () => {
    expect(order(moveWithin(items, "g2", -1))).toEqual(["g2", "b1", "g1"]);
  });

  it("στην άκρη της ενότητας δεν αλλάζει τίποτα", () => {
    expect(order(moveWithin(items, "g1", -1))).toEqual(["g1", "b1", "g2"]);
    expect(order(moveWithin(items, "b1", 1))).toEqual(["g1", "b1", "g2"]);
  });
});
