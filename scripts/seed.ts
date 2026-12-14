/**
 * Loads the shared document set into Supabase.
 *
 *   npm run seed              adds files from seed-docs/ that are not loaded yet
 *   npm run seed -- --replace re-loads every file (deletes the old shared copy first)
 *
 * Shared documents are visible to every visitor and cannot be deleted from
 * the website. Only this script creates them.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { detectKind } from "../src/lib/extract";
import { ingestDocument, sanitizeFilename } from "../src/lib/ingest";
import { getSupabase } from "../src/lib/supabase";

const SEED_DIR = path.join(process.cwd(), "seed-docs");

async function main() {
  const replace = process.argv.includes("--replace");
  const supabase = getSupabase();

  const files = (await readdir(SEED_DIR))
    .filter((file) => detectKind(file) !== null)
    .sort();

  if (files.length === 0) {
    console.log("No .pdf, .txt or .md files found in seed-docs/. Add some and run again.");
    return;
  }

  const { data: existing, error } = await supabase
    .from("documents")
    .select("id, name")
    .is("owner_id", null);

  if (error) throw new Error(`Could not read existing documents: ${error.message}`);

  const byName = new Map((existing ?? []).map((doc) => [doc.name, doc.id as string]));

  for (const file of files) {
    const name = sanitizeFilename(file);
    const existingId = byName.get(name);

    if (existingId && !replace) {
      console.log(`Skipped ${name} (already loaded, use --replace to reload)`);
      continue;
    }

    if (existingId) {
      await supabase.from("documents").delete().eq("id", existingId);
      console.log(`Removed old copy of ${name}`);
    }

    console.log(`Processing ${name} ...`);

    const result = await ingestDocument({
      filename: file,
      buffer: await readFile(path.join(SEED_DIR, file)),
      ownerId: null,
      limits: { maxPages: 1000, maxChunks: 5000 },
    });

    console.log(
      `Loaded ${result.name}: ${result.totalPages} pages, ${result.totalChunks} chunks`
    );
  }

  console.log("Done.");
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
