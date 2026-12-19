import { afterEach, describe, expect, it, vi } from "vitest";

import { emptySiteHome, siteMediaUrl } from "./helpers";
import { getSiteHome, getSiteWork, getSiteWorkSlugs } from "./queries-public";

const KEY = "img/00000000-0000-4000-8000-000000000001.jpg";

describe("siteMediaUrl", () => {
  it("should build the public storage URL of the site bucket", () => {
    expect(siteMediaUrl(KEY, "https://example.supabase.co/")).toBe(
      `https://example.supabase.co/storage/v1/object/public/site/${KEY}`,
    );
  });

  it("should give null without a Supabase URL", () => {
    expect(siteMediaUrl(KEY, "")).toBeNull();
  });
});

describe("public reads without a database", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("should never crash the public site", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    expect(await getSiteHome()).toEqual(emptySiteHome());
    expect(await getSiteWork("kafe-deigma")).toBeNull();
    expect(await getSiteWorkSlugs()).toEqual([]);
  });
});
