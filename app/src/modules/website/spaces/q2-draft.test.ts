import { describe, expect, it } from "vitest";

import { workInputSchema } from "../schemas-input";
import type { ManagedWork } from "../types";
import { draftOfWork, inputOfWork } from "./q2-draft";

const ID = "11111111-2222-4333-8444-555555555555";
const KEY = `img/${ID}.jpg`;

const work = (over: Partial<ManagedWork> = {}): ManagedWork => ({
  id: ID,
  isShown: false,
  sortOrder: 1,
  updatedAt: "2026-01-10T10:00:00Z",
  updatedByName: null,
  slug: "kafe-paradeigma",
  clientName: "Καφέ Παράδειγμα",
  clientId: null,
  isOwnProduction: false,
  isFeatured: true,
  industryEl: "Εστίαση",
  servicesEl: "Social media",
  deedsEl: ["Γύρισμα", "Μοντάζ"],
  summaryEl: "Μια σεζόν περιεχομένου.",
  summaryEn: null,
  leadEl: null,
  leadEn: null,
  descriptionEl: null,
  shootDate: "2026-02-01",
  cardImageKey: KEY,
  cardImageAltEl: "Το μπαρ του καφέ",
  cardImagePosition: "50% 30%",
  coverKey: null,
  coverMobileKey: null,
  coverAltEl: null,
  coverCaptionEl: null,
  briefEl: null,
  briefEn: null,
  shootEl: null,
  shootEn: null,
  resultsEl: null,
  reelWebmKey: null,
  reelMp4Key: null,
  reelPosterKey: null,
  reelAltEl: null,
  reelCaption: null,
  isInHero: false,
  heroOrder: null,
  videoHost: "vimeo",
  videoUrl: "https://vimeo.com/123",
  sectorIds: [],
  media: [],
  consent: { isGiven: false, history: [] },
  ...over,
});

describe("draftOfWork και inputOfWork", () => {
  it("μια αποθηκευμένη Δουλειά ξαναγίνεται έγκυρη είσοδος, ίδια", () => {
    const parsed = workInputSchema.parse(
      inputOfWork(draftOfWork(work()), work()),
    );
    expect(parsed).toMatchObject({
      id: ID,
      deedsEl: ["Γύρισμα", "Μοντάζ"],
      summaryEn: null,
      shootDate: "2026-02-01",
      cardImagePosition: "50% 30%",
      videoHost: "vimeo",
      resultsEl: null,
    });
  });

  it("κενά πεδία γίνονται null, οι γραμμές λίστα", () => {
    const draft = {
      ...draftOfWork(work()),
      videoHost: "" as const,
      videoUrl: " ",
      shootDate: "",
      resultsEl: "Πρώτο\n\nΔεύτερο",
      heroOrder: "2",
    };
    const input = inputOfWork(draft, work());
    expect(input.videoHost).toBeNull();
    expect(input.videoUrl).toBeNull();
    expect(input.shootDate).toBeNull();
    expect(input.resultsEl).toEqual(["Πρώτο", "Δεύτερο"]);
    expect(input.heroOrder).toBe(2);
  });

  it("νέα Δουλειά: χωρίς id, άδεια πεδία", () => {
    const draft = draftOfWork();
    expect(draft.slug).toBe("");
    expect(draft.cardImageKey).toBeNull();
    expect(inputOfWork(draft).id).toBeNull();
  });
});
