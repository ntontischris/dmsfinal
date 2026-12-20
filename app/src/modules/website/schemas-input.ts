import { z } from "zod";

import { siteGraphicSchema } from "./schemas-public";

// Ό,τι στέλνουν οι οθόνες Διαχείρισης. Ίδιοι κανόνες με τη βάση, με ελληνικά μηνύματα· η βάση ελέγχει ξανά.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const HEX = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export const SITE_KEY = new RegExp(
  `^(img/${HEX}\\.(jpg|png|webp|avif)|video/${HEX}\\.(mp4|webm))$`,
);
export const CONSENT_KEY = new RegExp(`^consent/${HEX}\\.(pdf|jpg|png|webp)$`);
const POSITION = /^(100|[1-9]?[0-9])% (100|[1-9]?[0-9])%$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const id = z.string().regex(UUID, "Άκυρο αναγνωριστικό.");
const entryId = id.nullable().default(null);

// Κείμενο: χωρίς κενά στις άκρες· κενό = null.
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Έως ${max} χαρακτήρες.`)
    .nullish()
    .transform((value) => (value ? value : null));
const required = (max: number, label: string) =>
  z
    .string()
    .trim()
    .min(1, `Συμπλήρωσε: ${label}.`)
    .max(max, `Έως ${max} χαρακτήρες.`);

const siteKey = z
  .string()
  .regex(SITE_KEY, "Το αρχείο δεν ανέβηκε σωστά· ανέβασέ το ξανά.");
const optionalKey = siteKey.nullish().transform((value) => value ?? null);
const position = z
  .string()
  .regex(POSITION, "Θέση σε μορφή «50% 30%».")
  .nullish()
  .transform((value) => value ?? null);
const lines = (count: number, max: number) =>
  z
    .array(z.string().trim().max(max, `Έως ${max} χαρακτήρες ανά γραμμή.`))
    .transform((items) => items.filter((item) => item.length > 0))
    .refine((items) => items.length <= count, `Έως ${count} γραμμές.`)
    .nullish()
    .transform((items) => (items && items.length > 0 ? items : null));
const slug = z
  .string()
  .trim()
  .toLowerCase()
  .max(80)
  .regex(SLUG, "Η διεύθυνση έχει μόνο λατινικά πεζά, αριθμούς και παύλες.");
const ids = z.array(id).default([]);

export const sectorInputSchema = z.object({
  id: entryId,
  slug,
  nameEl: required(80, "όνομα"),
  nameEn: optional(80),
  introEl: required(600, "εισαγωγή"),
  introEn: optional(600),
  graphic: siteGraphicSchema,
  itemIds: ids,
});

export const workInputSchema = z
  .object({
    id: entryId,
    slug,
    clientName: required(120, "όνομα πελάτη"),
    clientId: id.nullish().transform((value) => value ?? null),
    isOwnProduction: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
    industryEl: required(60, "κλάδος"),
    servicesEl: required(80, "υπηρεσίες"),
    deedsEl: lines(12, 80),
    summaryEl: optional(200),
    summaryEn: optional(200),
    leadEl: optional(1200),
    leadEn: optional(1200),
    descriptionEl: optional(300),
    shootDate: z
      .string()
      .regex(DAY, "Άκυρη ημερομηνία.")
      .nullish()
      .transform((value) => value ?? null),
    cardImageKey: siteKey,
    cardImageAltEl: required(200, "περιγραφή εικόνας κάρτας"),
    cardImagePosition: position,
    coverKey: optionalKey,
    coverMobileKey: optionalKey,
    coverAltEl: optional(200),
    coverCaptionEl: optional(200),
    briefEl: optional(3000),
    briefEn: optional(3000),
    shootEl: optional(3000),
    shootEn: optional(3000),
    resultsEl: lines(8, 300),
    reelWebmKey: optionalKey,
    reelMp4Key: optionalKey,
    reelPosterKey: optionalKey,
    reelAltEl: optional(200),
    reelCaption: optional(60),
    isInHero: z.boolean().default(false),
    heroOrder: z
      .number()
      .int()
      .nullish()
      .transform((value) => value ?? null),
    videoHost: z
      .enum(["vimeo", "youtube"])
      .nullish()
      .transform((value) => value ?? null),
    videoUrl: z
      .string()
      .trim()
      .max(500)
      .regex(/^https:\/\/\S+$/, "Σύνδεσμος που αρχίζει με https://.")
      .nullish()
      .transform((value) => value ?? null),
    sectorIds: ids,
  })
  .refine(
    (work) =>
      work.leadEl === null ||
      (work.coverKey !== null && work.coverAltEl !== null),
    {
      message: "Το case study θέλει εξώφυλλο με περιγραφή.",
      path: ["coverKey"],
    },
  )
  .refine(
    (work) =>
      !work.isInHero ||
      (work.reelMp4Key && work.reelPosterKey && work.reelAltEl),
    {
      message: "Για το hero χρειάζονται reel MP4, poster και περιγραφή.",
      path: ["reelMp4Key"],
    },
  )
  .refine((work) => (work.videoHost === null) === (work.videoUrl === null), {
    message: "Διάλεξε Vimeo ή YouTube μαζί με τον σύνδεσμο.",
    path: ["videoUrl"],
  });

const mediaItemSchema = z
  .object({
    section: z.enum(["gallery", "bts"]),
    kind: z.enum(["image", "video"]),
    key: siteKey,
    mp4Key: optionalKey,
    posterKey: optionalKey,
    altEl: required(200, "περιγραφή μέσου"),
  })
  .refine(
    (item) => item.section === "bts" || item.kind === "image",
    "Η gallery δέχεται μόνο εικόνες.",
  )
  .refine(
    (item) =>
      item.kind === "video" ||
      (item.mp4Key === null && item.posterKey === null),
    "MP4 και poster μόνο σε βίντεο.",
  );

export const mediaInputSchema = z.object({
  workId: id,
  media: z.array(mediaItemSchema).max(60, "Έως 60 μέσα ανά Δουλειά."),
});

const pixels = (max: number) =>
  z
    .number()
    .int()
    .min(1)
    .max(max)
    .nullish()
    .transform((value) => value ?? null);

export const logoInputSchema = z
  .object({
    id: entryId,
    clientName: required(120, "όνομα πελάτη"),
    clientId: id.nullish().transform((value) => value ?? null),
    imageKey: optionalKey,
    imageWidth: pixels(10000),
    imageHeight: pixels(10000),
    displayWidth: pixels(1000),
  })
  .refine(
    (logo) =>
      logo.imageKey === null ||
      (logo.imageWidth && logo.imageHeight && logo.displayWidth),
    {
      message: "Το λογότυπο θέλει διαστάσεις εικόνας και πλάτος προβολής.",
      path: ["displayWidth"],
    },
  );

export const teamInputSchema = z.object({
  id: entryId,
  userId: id.nullish().transform((value) => value ?? null),
  name: required(80, "όνομα"),
  nameEn: optional(80),
  titleEl: required(80, "ρόλος"),
  titleEn: optional(80),
  photoKey: siteKey,
  focus: position,
  isWide: z.boolean().default(false),
});

const entryKind = z.enum(["sector", "work", "logo", "team"]);

export const shownInputSchema = z.object({
  kind: entryKind,
  id,
  isShown: z.boolean(),
});
export const reorderInputSchema = z.object({
  kind: entryKind,
  id,
  direction: z.enum(["up", "down"]),
});
export const deleteInputSchema = z.object({ kind: entryKind, id });

export const consentInputSchema = z.object({
  kind: z.enum(["work", "logo", "team"]),
  id,
  action: z.enum(["given", "revoked"]),
  givenOn: z.string().regex(DAY, "Συμπλήρωσε πότε δόθηκε ή ανακλήθηκε."),
  how: required(500, "πώς δόθηκε"),
  attachmentKey: z
    .string()
    .regex(CONSENT_KEY, "Το συνημμένο δεν ανέβηκε σωστά· ανέβασέ το ξανά.")
    .nullish()
    .transform((value) => value ?? null),
});

export const uploadRequestSchema = z.object({
  purpose: z.enum(["image", "video", "consent"]),
  mime: z.string().min(1, "Άκυρο αρχείο."),
  size: z.number().int().positive("Άκυρο αρχείο."),
});

export const consentRefSchema = z.object({ consentId: id });
