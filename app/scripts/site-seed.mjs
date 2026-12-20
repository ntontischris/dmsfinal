// Φόρτωση του περιεχομένου της Ιστοσελίδας (#296) από φάκελο εκτός repo: manifest.json + media/.
//
//   node scripts/site-seed.mjs <φάκελος> --dry-run                    έλεγχος και σχέδιο, χωρίς δίκτυο
//   node scripts/site-seed.mjs <φάκελος> --target <host του Supabase>  ανέβασμα και εγγραφή
//
// Θέλει NEXT_PUBLIC_SUPABASE_URL και SUPABASE_SERVICE_ROLE_KEY στο περιβάλλον. Σε βάση που δεν είναι τοπική τρέχει μόνο
// με --target ίσο με το host της, για να μη γραφτεί ποτέ κατά λάθος άλλη βάση. Ξανατρέχει χωρίς διπλά: Τομείς και
// Δουλειές ταιριάζουν με το slug, λογότυπα και Ομάδα με το όνομα, τα αρχεία με το περιεχόμενό τους.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { createClient } from "@supabase/supabase-js";

import {
  logoRow, manifestFiles, parseManifest, sectorRow, shouldShow, storageKey, teamRow, workMediaRows, workRow,
} from "./lib/site-seed-plan.mjs";

const MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif",
  mp4: "video/mp4", webm: "video/webm" };

function readArgs(argv) {
  const [dir, ...rest] = argv;
  const flag = (name) => rest.includes(name);
  const value = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
  if (!dir) throw new Error("Δώσε τον φάκελο του περιεχομένου (manifest.json + media/)");
  return { dir, isDryRun: flag("--dry-run"), target: value("--target") };
}

function loadContent(dir) {
  const manifest = parseManifest(JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")));
  const keys = new Map(
    manifestFiles(manifest).map((name) => {
      const hash = createHash("sha256").update(readFileSync(join(dir, "media", name))).digest("hex");
      return [name, storageKey(hash, name)];
    }),
  );
  return { manifest, keys, keyOf: (name) => keys.get(name) };
}

function printPlan({ manifest, keys }) {
  const hidden = (list) => list.filter((entry) => !shouldShow(entry)).length;
  console.log(`Αρχεία: ${keys.size}`);
  console.log(`Τομείς: ${manifest.sectors.length}`);
  console.log(`Δουλειές: ${manifest.works.length} (κρυφές χωρίς Συναίνεση: ${hidden(manifest.works)})`);
  console.log(`Λογότυπα: ${manifest.logos.length} (κρυφά: ${hidden(manifest.logos)})`);
  console.log(`Ομάδα: ${manifest.team.length} (κρυφές: ${hidden(manifest.team)})`);
}

function connect(target) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error("Λείπουν NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  const host = new URL(url).hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1";
  if (!isLocal && target !== host) throw new Error(`Βάση ${host}: τρέξε ξανά με --target ${host} για επιβεβαίωση`);
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

const must = ({ data, error }, label) => {
  if (error) throw new Error(`${label}: ${error.message}`);
  return data;
};

async function uploadFiles(db, { dir, keys }) {
  for (const [name, key] of keys) {
    const ext = name.split(".").pop().toLowerCase();
    const { error } = await db.storage.from("site").upload(key, readFileSync(join(dir, "media", name)), {
      contentType: MIME[ext], cacheControl: "31536000", upsert: false,
    });
    if (error && !/exist|duplicate/i.test(error.message)) throw new Error(`Ανέβασμα ${name}: ${error.message}`);
  }
}

// Η Συναίνεση γράφεται μόνο αν δεν είναι ήδη η ισχύουσα με τα ίδια στοιχεία.
async function recordConsent(db, kind, id, consent) {
  if (!consent) return;
  const latest = must(
    await db.from("website_consents").select("action, given_on, how").eq("subject_kind", kind).eq("subject_id", id)
      .order("created_at", { ascending: false }).limit(1),
    "Συναίνεση",
  )[0];
  if (latest?.action === "given" && latest.given_on === consent.givenOn && latest.how === consent.how) return;
  must(
    await db.from("website_consents").insert({
      subject_kind: kind, subject_id: id, action: "given", given_on: consent.givenOn, how: consent.how,
    }),
    "Συναίνεση",
  );
}

async function saveByName(db, table, column, row) {
  const found = must(await db.from(table).select("id").eq(column, row[column]).limit(1), table)[0];
  if (found) {
    must(await db.from(table).update({ ...row, is_shown: false }).eq("id", found.id), table);
    return found.id;
  }
  return must(await db.from(table).insert({ ...row, is_shown: false }).select("id").single(), table).id;
}

async function seedWork(db, work, keyOf) {
  const row = { ...workRow(work, keyOf), is_shown: false };
  const { id } = must(await db.from("website_works").upsert(row, { onConflict: "slug" }).select("id").single(), work.slug);
  must(await db.from("website_work_media").delete().eq("work_id", id), `${work.slug} μέσα`);
  const media = workMediaRows(work, keyOf).map((m) => ({ ...m, work_id: id }));
  if (media.length) must(await db.from("website_work_media").insert(media), `${work.slug} μέσα`);
  await recordConsent(db, "work", id, work.consent);
  must(await db.from("website_works").update({ is_shown: shouldShow(work) }).eq("id", id), work.slug);
}

async function seedNamed(db, { table, column, kind, entries, toRow, keyOf }) {
  for (const entry of entries) {
    const id = await saveByName(db, table, column, toRow(entry, keyOf));
    await recordConsent(db, kind, id, entry.consent);
    must(await db.from(table).update({ is_shown: shouldShow(entry) }).eq("id", id), table);
  }
}

async function main() {
  const args = readArgs(process.argv.slice(2));
  const content = { ...loadContent(args.dir), dir: args.dir };
  printPlan(content);
  if (args.isDryRun) return;

  const db = connect(args.target);
  const { manifest, keyOf } = content;
  await uploadFiles(db, content);
  console.log("Αρχεία: ανέβηκαν");
  must(await db.from("website_sectors").upsert(manifest.sectors.map(sectorRow), { onConflict: "slug" }), "Τομείς");
  for (const work of manifest.works) await seedWork(db, work, keyOf);
  await seedNamed(db, { table: "website_logos", column: "client_name", kind: "logo", entries: manifest.logos, toRow: logoRow, keyOf });
  await seedNamed(db, { table: "website_team", column: "name", kind: "team", entries: manifest.team, toRow: teamRow, keyOf });
  console.log("Ολοκληρώθηκε");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
