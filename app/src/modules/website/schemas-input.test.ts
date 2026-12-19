import { describe, expect, it } from "vitest";

import {
  consentInputSchema,
  logoInputSchema,
  mediaInputSchema,
  sectorInputSchema,
  workInputSchema,
} from "./schemas-input";

const ID = "11111111-1111-4111-8111-111111111111";
const KEY = "img/00000000-0000-4000-8000-000000000001.jpg";

const makeWork = (overrides: Record<string, unknown> = {}) => ({
  slug: "kafe-deigma",
  clientName: "Καφέ Δείγμα",
  industryEl: "Εστίαση",
  servicesEl: "Reels",
  cardImageKey: KEY,
  cardImageAltEl: "Καφές",
  ...overrides,
});

describe("sectorInputSchema", () => {
  it("should trim texts, lowercase the slug and treat an empty English name as missing", () => {
    expect(
      sectorInputSchema.parse({
        slug: "Social-Media",
        nameEl: " Social ",
        nameEn: "",
        introEl: "Χ",
        graphic: "write",
      }),
    ).toEqual({
      id: null,
      slug: "social-media",
      nameEl: "Social",
      nameEn: null,
      introEl: "Χ",
      introEn: null,
      graphic: "write",
      itemIds: [],
    });
  });

  it("should reject a Greek slug and an unknown graphic", () => {
    const base = { nameEl: "Χ", introEl: "Χ" };
    expect(
      sectorInputSchema.safeParse({
        ...base,
        slug: "κοινωνικά",
        graphic: "motion",
      }).success,
    ).toBe(false);
    expect(
      sectorInputSchema.safeParse({
        ...base,
        slug: "social",
        graphic: "butter",
      }).success,
    ).toBe(false);
  });
});

describe("workInputSchema", () => {
  it("should accept a card-only work and fill the defaults", () => {
    const work = workInputSchema.parse(makeWork());
    expect(work).toMatchObject({
      id: null,
      isOwnProduction: false,
      leadEl: null,
      resultsEl: null,
      sectorIds: [],
    });
  });

  it("should require a cover for a case study", () => {
    expect(
      workInputSchema.safeParse(makeWork({ leadEl: "Η ιστορία." })).success,
    ).toBe(false);
    expect(
      workInputSchema.safeParse(
        makeWork({
          leadEl: "Η ιστορία.",
          coverKey: KEY,
          coverAltEl: "Εξώφυλλο",
        }),
      ).success,
    ).toBe(true);
  });

  it("should drop empty result lines and keep pending results as null", () => {
    expect(
      workInputSchema.parse(makeWork({ resultsEl: ["+40% κρατήσεις", " "] }))
        .resultsEl,
    ).toEqual(["+40% κρατήσεις"]);
    expect(
      workInputSchema.parse(makeWork({ resultsEl: [" "] })).resultsEl,
    ).toBeNull();
  });

  it("should accept only keys given by the upload slot", () => {
    expect(
      workInputSchema.safeParse(makeWork({ cardImageKey: "../secret.jpg" }))
        .success,
    ).toBe(false);
  });

  it("should need a reel, poster and alt for the hero", () => {
    expect(
      workInputSchema.safeParse(makeWork({ isInHero: true })).success,
    ).toBe(false);
  });

  it("should need both video host and https url", () => {
    expect(
      workInputSchema.safeParse(makeWork({ videoHost: "vimeo" })).success,
    ).toBe(false);
    expect(
      workInputSchema.safeParse(
        makeWork({ videoHost: "vimeo", videoUrl: "http://vimeo.com/1" }),
      ).success,
    ).toBe(false);
    expect(
      workInputSchema.safeParse(
        makeWork({ videoHost: "vimeo", videoUrl: "https://vimeo.com/1" }),
      ).success,
    ).toBe(true);
  });
});

describe("mediaInputSchema", () => {
  it("should allow only images in the gallery", () => {
    const video = {
      section: "gallery",
      kind: "video",
      key: KEY,
      altEl: "Βίντεο",
    };
    expect(
      mediaInputSchema.safeParse({ workId: ID, media: [video] }).success,
    ).toBe(false);
    expect(
      mediaInputSchema.safeParse({
        workId: ID,
        media: [{ ...video, section: "bts" }],
      }).success,
    ).toBe(true);
  });
});

describe("logoInputSchema", () => {
  it("should accept a text-only logo and require sizes with an image", () => {
    expect(
      logoInputSchema.parse({ clientName: "Παράδειγμα Α.Ε." }),
    ).toMatchObject({ imageKey: null, displayWidth: null });
    expect(
      logoInputSchema.safeParse({
        clientName: "Παράδειγμα Α.Ε.",
        imageKey: KEY,
      }).success,
    ).toBe(false);
    expect(
      logoInputSchema.safeParse({
        clientName: "Παράδειγμα Α.Ε.",
        imageKey: KEY,
        imageWidth: 400,
        imageHeight: 120,
        displayWidth: 140,
      }).success,
    ).toBe(true);
  });
});

describe("consentInputSchema", () => {
  it("should require when and how", () => {
    const base = { kind: "work", id: ID, action: "given" };
    expect(
      consentInputSchema.safeParse({ ...base, givenOn: "2026-01-15", how: " " })
        .success,
    ).toBe(false);
    expect(
      consentInputSchema.safeParse({ ...base, givenOn: "", how: "Email" })
        .success,
    ).toBe(false);
    expect(
      consentInputSchema.parse({ ...base, givenOn: "2026-01-15", how: "Email" })
        .attachmentKey,
    ).toBeNull();
  });

  it("should accept attachments only from the private consent bucket", () => {
    const base = {
      kind: "logo",
      id: ID,
      action: "given",
      givenOn: "2026-01-15",
      how: "Email",
    };
    expect(
      consentInputSchema.safeParse({ ...base, attachmentKey: KEY }).success,
    ).toBe(false);
    expect(
      consentInputSchema.safeParse({
        ...base,
        attachmentKey: "consent/00000000-0000-4000-8000-000000000001.pdf",
      }).success,
    ).toBe(true);
  });
});
