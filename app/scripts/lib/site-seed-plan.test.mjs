import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  logoRow, manifestFiles, parseManifest, shouldShow, storageKey, workMediaRows, workRow,
} from "./site-seed-plan.mjs";

const example = () => JSON.parse(readFileSync(new URL("../site-content.example.json", import.meta.url), "utf8"));
const keyOf = (name) => `img/${name}`;

describe("parseManifest", () => {
  it("should accept the example manifest", () => {
    expect(parseManifest(example()).works).toHaveLength(1);
  });

  it("should reject consent without how it was given", () => {
    const manifest = example();
    manifest.works[0].consent = { givenOn: "2026-03-10", how: "" };
    expect(() => parseManifest(manifest)).toThrow();
  });

  it("should reject an unknown service graphic", () => {
    const manifest = example();
    manifest.sectors[0].graphic = "sparkles";
    expect(() => parseManifest(manifest)).toThrow();
  });
});

describe("manifestFiles", () => {
  it("should list every file once, without the missing ones", () => {
    const files = manifestFiles(parseManifest(example()));
    expect(files).toContain("works/fantastiki-etaireia/bts-1.mp4");
    expect(files).toContain("logos/fantastiki.png");
    expect(new Set(files).size).toBe(files.length);
    expect(files).not.toContain(null);
  });
});

describe("storageKey", () => {
  const hash = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  it("should give the same uuid key for the same content", () => {
    expect(storageKey(hash, "a.JPEG")).toBe(storageKey(hash, "b.jpeg"));
  });

  it("should match the database key format for images and videos", () => {
    const pattern = /^(img|video)\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp|avif|mp4|webm)$/;
    expect(storageKey(hash, "x.jpeg")).toMatch(pattern);
    expect(storageKey(hash, "x.webm")).toMatch(/^video\//);
  });
});

describe("rows", () => {
  it("should map a work with its reel absent and its media ordered", () => {
    const work = parseManifest(example()).works[0];
    const row = workRow(work, keyOf);
    expect(row).toMatchObject({ slug: "fantastiki-etaireia", is_in_hero: false, reel_mp4_key: null, shoot_date: "2026-03-01" });
    const media = workMediaRows(work, keyOf);
    expect(media.map((m) => [m.section, m.sort_order])).toEqual([["gallery", 1], ["bts", 1]]);
    expect(media[1]).toMatchObject({ kind: "video", mp4_key: "img/works/fantastiki-etaireia/bts-1.mp4" });
  });

  it("should keep a text-only logo without image fields", () => {
    const logo = parseManifest(example()).logos[1];
    expect(logoRow(logo, keyOf)).toMatchObject({ image_key: null, image_width: null, display_width: null });
  });

  it("should show only consented entries or own productions", () => {
    const manifest = parseManifest(example());
    expect(shouldShow(manifest.works[0])).toBe(true);
    expect(shouldShow(manifest.logos[0])).toBe(false);
    expect(shouldShow({ isOwnProduction: true, consent: null })).toBe(true);
  });
});
