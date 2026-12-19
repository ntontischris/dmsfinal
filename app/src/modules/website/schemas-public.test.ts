import { describe, expect, it } from "vitest";

import {
  siteHomeSchema,
  siteWorkOrNullSchema,
  siteWorkSlugsSchema,
} from "./schemas-public";

const KEY = "img/00000000-0000-4000-8000-000000000001.jpg";

const makeHome = () => ({
  sectors: [
    {
      slug: "social-media",
      name: "Social media",
      intro: "Κάθε μήνα.",
      graphic: "motion",
    },
  ],
  works: [
    {
      slug: "kafe-deigma",
      clientName: "Καφέ Δείγμα",
      industry: "Εστίαση",
      services: "Reels",
      summary: null,
      isFeatured: true,
      hasStory: true,
      card: { key: KEY, alt: "Καφές", position: "50% 30%" },
    },
  ],
  reels: [
    {
      slug: "kafe-deigma",
      clientName: "Καφέ Δείγμα",
      caption: "Backstage",
      webm: null,
      mp4: "video/00000000-0000-4000-8000-000000000002.mp4",
      poster: KEY,
      alt: "Reel",
    },
  ],
  logos: [
    {
      name: "Παράδειγμα Α.Ε.",
      image: KEY,
      width: 400,
      height: 120,
      displayWidth: 140,
    },
    {
      name: "Μόνο όνομα",
      image: null,
      width: null,
      height: null,
      displayWidth: null,
    },
  ],
  team: [
    {
      name: "Μαρία Παπαδοπούλου",
      title: "Παραγωγή",
      photo: KEY,
      focus: null,
      isWide: false,
    },
  ],
});

const makeWork = () => ({
  slug: "kafe-deigma",
  clientName: "Καφέ Δείγμα",
  industry: "Εστίαση",
  services: "Reels",
  deeds: ["Reels", "Vlogs"],
  summary: null,
  lead: "Η ιστορία.",
  description: null,
  shootDate: "2026-03-01",
  cover: { key: KEY, mobileKey: null, alt: "Εξώφυλλο", caption: null },
  brief: null,
  shoot: null,
  results: null,
  gallery: [{ key: KEY, alt: "Πιάτο" }],
  bts: [{ kind: "image", key: KEY, mp4: null, poster: null, alt: "Γύρισμα" }],
  next: { slug: "allo", clientName: "Άλλο" },
});

describe("siteHomeSchema", () => {
  it("should parse the exact shape of website_home", () => {
    expect(siteHomeSchema.parse(makeHome())).toEqual(makeHome());
  });

  it("should drop fields the public site must never carry", () => {
    const home = makeHome();
    const leaky = { ...home, team: [{ ...home.team[0], userId: "x" }] };
    expect(siteHomeSchema.parse(leaky).team[0]).not.toHaveProperty("userId");
  });

  it("should reject an unknown sector graphic", () => {
    const home = makeHome();
    const bad = {
      ...home,
      sectors: [{ ...home.sectors[0], graphic: "butter" }],
    };
    expect(siteHomeSchema.safeParse(bad).success).toBe(false);
  });
});

describe("siteWorkOrNullSchema", () => {
  it("should parse a case study and null for an unpublished one", () => {
    expect(siteWorkOrNullSchema.parse(makeWork())).toEqual(makeWork());
    expect(siteWorkOrNullSchema.parse(null)).toBeNull();
  });

  it("should accept pending results and the last case study without next", () => {
    const work = { ...makeWork(), results: null, next: null };
    expect(siteWorkOrNullSchema.parse(work)?.next).toBeNull();
  });
});

describe("siteWorkSlugsSchema", () => {
  it("should turn a missing list into an empty one", () => {
    expect(siteWorkSlugsSchema.parse(null)).toEqual([]);
    expect(siteWorkSlugsSchema.parse(["a", "b"])).toEqual(["a", "b"]);
  });
});
