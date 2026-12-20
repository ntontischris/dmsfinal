import { z } from "zod";

import type { SiteHome, SiteWork } from "./types";

// Το σχήμα της δημόσιας ανάγνωσης (public.website_home, public.website_work). Ό,τι επιπλέον στείλει η βάση πετιέται.

const text = z.string();
const optionalText = z.string().nullable();

export const siteGraphicSchema = z.enum([
  "motion",
  "play",
  "rec",
  "flash",
  "pattern",
  "write",
]);

const sectorSchema = z.object({
  slug: text,
  name: text,
  intro: text,
  graphic: siteGraphicSchema,
});

const workCardSchema = z.object({
  slug: text,
  clientName: text,
  industry: text,
  services: text,
  summary: optionalText,
  isFeatured: z.boolean(),
  hasStory: z.boolean(),
  card: z.object({ key: text, alt: text, position: optionalText }),
});

const reelSchema = z.object({
  slug: text,
  clientName: text,
  caption: optionalText,
  webm: optionalText,
  mp4: text,
  poster: text,
  alt: text,
});

const dimension = z.number().int().positive().nullable();

const logoSchema = z.object({
  name: text,
  image: optionalText,
  width: dimension,
  height: dimension,
  displayWidth: dimension,
});

const personSchema = z.object({
  name: text,
  title: text,
  photo: text,
  focus: optionalText,
  isWide: z.boolean(),
});

export const siteHomeSchema: z.ZodType<SiteHome> = z.object({
  sectors: z.array(sectorSchema),
  works: z.array(workCardSchema),
  reels: z.array(reelSchema),
  logos: z.array(logoSchema),
  team: z.array(personSchema),
});

const workMediaSchema = z.object({
  kind: z.enum(["image", "video"]),
  key: text,
  mp4: optionalText,
  poster: optionalText,
  alt: text,
});

export const siteWorkSchema: z.ZodType<SiteWork> = z.object({
  slug: text,
  clientName: text,
  industry: text,
  services: text,
  deeds: z.array(text),
  summary: optionalText,
  lead: text,
  description: optionalText,
  shootDate: optionalText,
  cover: z.object({
    key: text,
    mobileKey: optionalText,
    alt: text,
    caption: optionalText,
  }),
  brief: optionalText,
  shoot: optionalText,
  results: z.array(text).nullable(),
  gallery: z.array(z.object({ key: text, alt: text })),
  bts: z.array(workMediaSchema),
  next: z.object({ slug: text, clientName: text }).nullable(),
});

export const siteWorkOrNullSchema = siteWorkSchema.nullable();

export const siteWorkSlugsSchema = z
  .array(text)
  .nullable()
  .transform((slugs) => slugs ?? []);
