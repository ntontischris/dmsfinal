import type { ManagedWork } from "../types";
import { joinLines, linesOf } from "./q-model";

// Το πρόχειρο της φόρμας Δουλειάς: κείμενα ως string (κενό = χωρίς), λίστες ως γραμμές, αρχεία ως κλειδιά.
// Γίνεται είσοδος του saveWork· τους κανόνες τους ξαναελέγχουν το zod και η βάση.

type Key = string | null;

export interface WorkDraft {
  slug: string;
  clientName: string;
  isOwnProduction: boolean;
  isFeatured: boolean;
  industryEl: string;
  servicesEl: string;
  deedsEl: string;
  summaryEl: string;
  summaryEn: string;
  leadEl: string;
  leadEn: string;
  descriptionEl: string;
  shootDate: string;
  cardImageKey: Key;
  cardImageAltEl: string;
  cardImagePosition: string;
  coverKey: Key;
  coverMobileKey: Key;
  coverAltEl: string;
  coverCaptionEl: string;
  briefEl: string;
  briefEn: string;
  shootEl: string;
  shootEn: string;
  resultsEl: string;
  reelWebmKey: Key;
  reelMp4Key: Key;
  reelPosterKey: Key;
  reelAltEl: string;
  reelCaption: string;
  isInHero: boolean;
  heroOrder: string;
  videoHost: "" | "vimeo" | "youtube";
  videoUrl: string;
  sectorIds: string[];
}

export type SetDraft = <K extends keyof WorkDraft>(
  key: K,
) => (value: WorkDraft[K]) => void;

const text = (value: string | null | undefined): string => value ?? "";

export const draftOfWork = (work?: ManagedWork): WorkDraft => ({
  slug: text(work?.slug),
  clientName: text(work?.clientName),
  isOwnProduction: work?.isOwnProduction ?? false,
  isFeatured: work?.isFeatured ?? false,
  industryEl: text(work?.industryEl),
  servicesEl: text(work?.servicesEl),
  deedsEl: joinLines(work?.deedsEl ?? null),
  summaryEl: text(work?.summaryEl),
  summaryEn: text(work?.summaryEn),
  leadEl: text(work?.leadEl),
  leadEn: text(work?.leadEn),
  descriptionEl: text(work?.descriptionEl),
  shootDate: text(work?.shootDate),
  cardImageKey: work?.cardImageKey ?? null,
  cardImageAltEl: text(work?.cardImageAltEl),
  cardImagePosition: text(work?.cardImagePosition),
  coverKey: work?.coverKey ?? null,
  coverMobileKey: work?.coverMobileKey ?? null,
  coverAltEl: text(work?.coverAltEl),
  coverCaptionEl: text(work?.coverCaptionEl),
  briefEl: text(work?.briefEl),
  briefEn: text(work?.briefEn),
  shootEl: text(work?.shootEl),
  shootEn: text(work?.shootEn),
  resultsEl: joinLines(work?.resultsEl ?? null),
  reelWebmKey: work?.reelWebmKey ?? null,
  reelMp4Key: work?.reelMp4Key ?? null,
  reelPosterKey: work?.reelPosterKey ?? null,
  reelAltEl: text(work?.reelAltEl),
  reelCaption: text(work?.reelCaption),
  isInHero: work?.isInHero ?? false,
  heroOrder:
    work?.heroOrder === null || work?.heroOrder === undefined
      ? ""
      : String(work.heroOrder),
  videoHost: work?.videoHost ?? "",
  videoUrl: text(work?.videoUrl),
  sectorIds: work?.sectorIds ?? [],
});

const orNull = (value: string): string | null =>
  value.trim() === "" ? null : value;

// Η είσοδος του saveWork. Το clientId (εσωτερική αναφορά) μένει όπως είναι.
export const inputOfWork = (draft: WorkDraft, work?: ManagedWork) => {
  const heroOrder = Number.parseInt(draft.heroOrder, 10);
  return {
    ...draft,
    id: work?.id ?? null,
    clientId: work?.clientId ?? null,
    deedsEl: linesOf(draft.deedsEl),
    resultsEl: linesOf(draft.resultsEl),
    shootDate: orNull(draft.shootDate),
    cardImagePosition: orNull(draft.cardImagePosition),
    heroOrder: Number.isFinite(heroOrder) ? heroOrder : null,
    videoHost: draft.videoHost === "" ? null : draft.videoHost,
    videoUrl: orNull(draft.videoUrl),
  };
};
