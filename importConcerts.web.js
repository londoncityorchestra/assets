// backend/importConcerts.web.js
// One-off importer for the LCO concert archive.
// Fetches concerts.json plus the posters and programme PDFs from a public URL,
// copies the files into the Wix Media Manager and creates one item per concert
// in the "Concerts" CMS collection. Safe to run several times: concerts that
// already exist (same slug) are skipped, so just run it again until it says
// "remaining: 0".
//
// How to run: open this file in the Wix code editor and use the
// "Test function" (play) button on importBatch, with argument 0, then 8, 16...
// or simply run it repeatedly with the default argument.

import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { fetch } from 'wix-fetch';
import { mediaManager } from 'wix-media-backend';

// Public base URL of the "Website export" folder (no trailing slash)
const BASE = 'https://raw.githubusercontent.com/londoncityorchestra/assets/main';
const COLLECTION = 'Concerts';
const BATCH = 6; // concerts per run, keeps each run well under the time limit

async function importOne(c) {
  const item = {
    title: c.title,
    slug: c.slug,
    number: c.number === '' ? null : Number(c.number),
    date: new Date(c.date + 'T19:30:00Z'),
    dateLabel: c.dateLabel,
    status: c.status,
    venue: c.venue,
    conductors: c.conductors,
    soloists: c.soloists,
    programme: c.programme,
    notes: c.notes,
  };
  if (c.posterFile) {
    const r = await mediaManager.importFile('/LCO archive/posters', `${BASE}/${encodeURI(c.posterFile)}`, {
      mediaOptions: { mimeType: 'image/jpeg', mediaType: 'image' },
      metadataOptions: { isPrivate: false, isVisitorUpload: false },
    });
    item.poster = r.fileUrl;
  }
  if (c.programmeFile) {
    const r = await mediaManager.importFile('/LCO archive/programmes', `${BASE}/${encodeURI(c.programmeFile)}`, {
      mediaOptions: { mimeType: 'application/pdf', mediaType: 'document' },
      metadataOptions: { isPrivate: false, isVisitorUpload: false },
    });
    item.programmePdf = r.fileUrl;
  }
  return wixData.insert(COLLECTION, item, { suppressAuth: true });
}

export const importBatch = webMethod(Permissions.Admin, async () => {
  const res = await fetch(`${BASE}/concerts.json`);
  const concerts = await res.json();
  const existing = await wixData.query(COLLECTION).limit(1000).find({ suppressAuth: true });
  const done = new Set(existing.items.map((i) => i.slug));
  const todo = concerts.filter((c) => !done.has(c.slug));
  const log = [];
  for (const c of todo.slice(0, BATCH)) {
    try {
      await importOne(c);
      log.push(`ok   ${c.date} ${c.title}`);
    } catch (e) {
      log.push(`FAIL ${c.date} ${c.title}: ${e.message}`);
    }
  }
  return { imported: log, remaining: Math.max(0, todo.length - BATCH) };
});
