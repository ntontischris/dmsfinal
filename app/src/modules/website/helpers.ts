import type { SiteHome } from "./types";

// Βοηθητικά της Ιστοσελίδας, χωρίς βάση.

export const SITE_BUCKET = "site";
export const CONSENT_BUCKET = "site-consents";

// Η αρχική χωρίς περιεχόμενο: ό,τι δείχνει το site όταν η βάση λείπει ή δεν απαντά.
export const emptySiteHome = (): SiteHome => ({
  sectors: [],
  works: [],
  reels: [],
  logos: [],
  team: [],
});

// Η δημόσια διεύθυνση ενός αρχείου του bucket «site». Χωρίς Supabase URL: null.
export const siteMediaUrl = (
  key: string,
  baseUrl: string | undefined = process.env.NEXT_PUBLIC_SUPABASE_URL,
): string | null => {
  if (!baseUrl) return null;
  const path = key.split("/").map(encodeURIComponent).join("/");
  return `${baseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${SITE_BUCKET}/${path}`;
};
