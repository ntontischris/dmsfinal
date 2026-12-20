// Το σχέδιο της φόρτωσης περιεχομένου της Ιστοσελίδας (#296): από το manifest (εκτός repo) στις γραμμές της βάσης.
// Καθαρές συναρτήσεις, χωρίς δίκτυο: το scripts/site-seed.mjs ανεβάζει τα αρχεία και γράφει ό,τι σχεδιάζεται εδώ.
import { z } from "zod";

const text = (max) => z.string().trim().min(1).max(max);
const file = z.string().regex(/^[\w./-]+\.(jpe?g|png|webp|avif|mp4|webm)$/i, "Αρχείο εικόνας ή βίντεο του φακέλου media");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const position = z.string().regex(/^\d{1,3}% \d{1,3}%$/).nullable();

// Η Συναίνεση δημοσίευσης γράφεται όπως δόθηκε: πότε και πώς. Χωρίς αυτήν η εγγραφή μπαίνει κρυφή.
const consent = z.object({ givenOn: isoDate, how: text(500) }).strict().nullable();

const sector = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: text(80),
  intro: text(600),
  graphic: z.enum(["motion", "play", "rec", "flash", "pattern", "write"]),
  order: z.number().int(),
});

const btsItem = z.object({
  kind: z.enum(["image", "video"]),
  key: file,
  mp4: file.nullable(),
  poster: file.nullable(),
  alt: text(200),
});

const work = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  clientName: text(120),
  industry: text(60),
  services: text(80),
  summary: text(200).nullable(),
  isFeatured: z.boolean(),
  isOwnProduction: z.boolean(),
  order: z.number().int(),
  card: z.object({ key: file, alt: text(200), position }),
  lead: text(1200),
  description: text(300).nullable(),
  deeds: z.array(text(80)).max(12),
  shootDate: isoDate.nullable(),
  cover: z.object({ key: file, mobileKey: file.nullable(), alt: text(200), caption: text(200).nullable() }),
  brief: text(3000).nullable(),
  shoot: text(3000).nullable(),
  results: z.array(text(300)).max(8).nullable(),
  gallery: z.array(z.object({ key: file, alt: text(200) })),
  bts: z.array(btsItem),
  reel: z
    .object({
      webm: file.nullable(),
      mp4: file,
      poster: file,
      alt: text(200),
      caption: text(60).nullable(),
      inHero: z.boolean(),
      heroOrder: z.number().int().nullable(),
    })
    .nullable(),
  consent,
});

const logo = z.object({
  name: text(120),
  key: file.nullable(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  displayWidth: z.number().int().positive().nullable(),
  order: z.number().int(),
  consent,
});

const person = z.object({
  name: text(80),
  title: text(80),
  key: file,
  focus: position,
  isWide: z.boolean(),
  order: z.number().int(),
  consent,
});

const manifestSchema = z.object({
  version: z.literal(1),
  sectors: z.array(sector),
  works: z.array(work),
  logos: z.array(logo),
  team: z.array(person),
});

export function parseManifest(json) {
  return manifestSchema.parse(json);
}

// Όλα τα αρχεία που ανεβαίνουν, μία φορά το καθένα.
export function manifestFiles(manifest) {
  const files = [
    ...manifest.works.flatMap((w) => [
      w.card.key,
      w.cover.key,
      w.cover.mobileKey,
      ...w.gallery.map((g) => g.key),
      ...w.bts.flatMap((b) => [b.key, b.mp4, b.poster]),
      ...(w.reel ? [w.reel.webm, w.reel.mp4, w.reel.poster] : []),
    ]),
    ...manifest.logos.map((l) => l.key),
    ...manifest.team.map((t) => t.key),
  ];
  return [...new Set(files.filter(Boolean))];
}

const VIDEO = new Set(["mp4", "webm"]);

// Σταθερό κλειδί από το περιεχόμενο του αρχείου: ίδιο αρχείο, ίδιο κλειδί, άρα η ξαναφόρτωση δεν διπλασιάζει τίποτα.
export function storageKey(sha256Hex, fileName) {
  const raw = fileName.split(".").pop().toLowerCase();
  const ext = raw === "jpeg" ? "jpg" : raw;
  const h = sha256Hex.slice(0, 32);
  const variant = ((parseInt(h[16], 16) & 0x3) | 0x8).toString(16);
  const uuid = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${variant}${h.slice(17, 20)}-${h.slice(20, 32)}`;
  return `${VIDEO.has(ext) ? "video" : "img"}/${uuid}.${ext}`;
}

const keyOrNull = (keyOf, name) => (name ? keyOf(name) : null);

export function sectorRow(s) {
  return { slug: s.slug, name_el: s.name, intro_el: s.intro, graphic: s.graphic, sort_order: s.order, is_shown: true };
}

export function workRow(w, keyOf) {
  const reel = w.reel;
  return {
    slug: w.slug,
    client_name: w.clientName,
    is_own_production: w.isOwnProduction,
    is_featured: w.isFeatured,
    industry_el: w.industry,
    services_el: w.services,
    deeds_el: w.deeds.length ? w.deeds : null,
    summary_el: w.summary,
    lead_el: w.lead,
    description_el: w.description,
    shoot_date: w.shootDate,
    card_image_key: keyOf(w.card.key),
    card_image_alt_el: w.card.alt,
    card_image_position: w.card.position,
    cover_key: keyOf(w.cover.key),
    cover_mobile_key: keyOrNull(keyOf, w.cover.mobileKey),
    cover_alt_el: w.cover.alt,
    cover_caption_el: w.cover.caption,
    brief_el: w.brief,
    shoot_el: w.shoot,
    results_el: w.results,
    reel_webm_key: keyOrNull(keyOf, reel?.webm),
    reel_mp4_key: keyOrNull(keyOf, reel?.mp4),
    reel_poster_key: keyOrNull(keyOf, reel?.poster),
    reel_alt_el: reel?.alt ?? null,
    reel_caption: reel?.caption ?? null,
    is_in_hero: reel?.inHero ?? false,
    hero_order: reel?.heroOrder ?? null,
    sort_order: w.order,
  };
}

export function workMediaRows(w, keyOf) {
  const gallery = w.gallery.map((g, i) => ({
    section: "gallery", kind: "image", key: keyOf(g.key), mp4_key: null, poster_key: null, alt_el: g.alt, sort_order: i + 1,
  }));
  const bts = w.bts.map((b, i) => ({
    section: "bts",
    kind: b.kind,
    key: keyOf(b.key),
    mp4_key: b.kind === "video" ? keyOrNull(keyOf, b.mp4) : null,
    poster_key: b.kind === "video" ? keyOrNull(keyOf, b.poster) : null,
    alt_el: b.alt,
    sort_order: i + 1,
  }));
  return [...gallery, ...bts];
}

export function logoRow(l, keyOf) {
  const hasImage = Boolean(l.key);
  return {
    client_name: l.name,
    image_key: hasImage ? keyOf(l.key) : null,
    image_width: hasImage ? l.width : null,
    image_height: hasImage ? l.height : null,
    display_width: hasImage ? l.displayWidth : null,
    sort_order: l.order,
  };
}

export function teamRow(t, keyOf) {
  return { name: t.name, title_el: t.title, photo_key: keyOf(t.key), focus: t.focus, is_wide: t.isWide, sort_order: t.order };
}

// Φαίνεται μόνο ό,τι έχει Συναίνεση, ή είναι δική μας παραγωγή.
export function shouldShow(entry) {
  return Boolean(entry.isOwnProduction) || entry.consent !== null;
}
