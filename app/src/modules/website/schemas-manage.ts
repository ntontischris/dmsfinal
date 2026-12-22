import { z } from "zod";

import { siteGraphicSchema } from "./schemas-public";
import type { WebsiteManage } from "./types";

// Το σχήμα της public.website_manage_list(): όλα, και τα κρυφά, με τη Συναίνεση και το ιστορικό της.

const text = z.string();
const optionalText = z.string().nullable();
const optionalNumber = z.number().int().nullable();
const textList = z.array(text).nullable();

const consentSchema = z.object({
  isGiven: z.boolean(),
  history: z.array(
    z.object({
      id: text,
      action: z.enum(["given", "revoked"]),
      givenOn: text,
      how: text,
      hasAttachment: z.boolean(),
      createdAt: text,
      recordedByName: optionalText,
    }),
  ),
});

const entry = {
  id: text,
  isShown: z.boolean(),
  sortOrder: z.number().int(),
  updatedAt: text,
  updatedByName: optionalText,
};

const sectorSchema = z.object({
  ...entry,
  slug: text,
  nameEl: text,
  nameEn: optionalText,
  introEl: text,
  introEn: optionalText,
  graphic: siteGraphicSchema,
  itemIds: z.array(text),
});

const mediaSchema = z.object({
  id: text,
  section: z.enum(["gallery", "bts"]),
  kind: z.enum(["image", "video"]),
  key: text,
  mp4Key: optionalText,
  posterKey: optionalText,
  altEl: text,
  sortOrder: z.number().int(),
});

const workSchema = z.object({
  ...entry,
  slug: text,
  clientName: text,
  clientId: optionalText,
  isOwnProduction: z.boolean(),
  isFeatured: z.boolean(),
  industryEl: text,
  servicesEl: text,
  deedsEl: textList,
  summaryEl: optionalText,
  summaryEn: optionalText,
  leadEl: optionalText,
  leadEn: optionalText,
  descriptionEl: optionalText,
  shootDate: optionalText,
  cardImageKey: text,
  cardImageAltEl: text,
  cardImagePosition: optionalText,
  coverKey: optionalText,
  coverMobileKey: optionalText,
  coverAltEl: optionalText,
  coverCaptionEl: optionalText,
  briefEl: optionalText,
  briefEn: optionalText,
  shootEl: optionalText,
  shootEn: optionalText,
  resultsEl: textList,
  reelWebmKey: optionalText,
  reelMp4Key: optionalText,
  reelPosterKey: optionalText,
  reelAltEl: optionalText,
  reelCaption: optionalText,
  isInHero: z.boolean(),
  heroOrder: optionalNumber,
  videoHost: z.enum(["vimeo", "youtube"]).nullable(),
  videoUrl: optionalText,
  sectorIds: z.array(text),
  media: z.array(mediaSchema),
  consent: consentSchema,
});

const logoSchema = z.object({
  ...entry,
  clientName: text,
  clientId: optionalText,
  imageKey: optionalText,
  imageWidth: optionalNumber,
  imageHeight: optionalNumber,
  displayWidth: optionalNumber,
  consent: consentSchema,
});

const personSchema = z.object({
  ...entry,
  userId: optionalText,
  name: text,
  nameEn: optionalText,
  titleEl: text,
  titleEn: optionalText,
  photoKey: text,
  focus: optionalText,
  isWide: z.boolean(),
  consent: consentSchema,
});

export const websiteManageSchema: z.ZodType<WebsiteManage> = z.object({
  sectors: z.array(sectorSchema),
  works: z.array(workSchema),
  logos: z.array(logoSchema),
  team: z.array(personSchema),
  catalogue: z.array(
    z.object({ id: text, kind: z.enum(["package", "service"]), name: text }),
  ),
  teamUsers: z.array(z.object({ userId: text, name: text })),
});

// Οι απαντήσεις των RPC εγγραφής.
export const savedSchema = z.object({
  id: text,
  removedKeys: z.array(text).optional().default([]),
});
export const removedSchema = z.object({ removedKeys: z.array(text) });
export const slotSchema = z.object({
  bucket: z.enum(["site", "site-consents"]),
  path: text,
});
