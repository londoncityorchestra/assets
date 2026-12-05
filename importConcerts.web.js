// backend/importConcerts.web.js
// One-off importer for the LCO concert archive (linked collections).
// Reads archive.json plus the posters and programme PDFs from the public GitHub repo,
// copies the files into the Wix Media Manager and fills five CMS collections:
// Venues, Conductors, Composers, Concerts and Pieces.
//
// Run importBatch with the "Test function" button until it reports remaining: 0.
// Each run does the lookups (first run only) and then 6 concerts with their pieces.
// Safe to re-run: finished concerts are skipped, half-finished ones are redone.

import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import { fetch } from 'wix-fetch';
import { mediaManager } from 'wix-media-backend';

const BASE = 'https://raw.githubusercontent.com/londoncityorchestra/assets/main';
const BATCH = 6;
const OPTS = { suppressAuth: true };

async function all(collection) {
  let res = await wixData.query(collection).limit(1000).find(OPTS);
  let items = res.items;
  while (res.hasNext()) { res = await res.next(); items = items.concat(res.items); }
  return items;
}

// The primary field (key "title") holds the slug; the display name goes in "name".
// Make sure every venue / conductor / composer exists; return slug -> _id
async function ensure(collection, rows) {
  const existing = await all(collection);
  const ids = Object.fromEntries(existing.map((i) => [i.title, i._id]));
  const missing = rows.filter((r) => !ids[r.slug]).map(({ slug, title, ...rest }) => ({ title: slug, name: title, ...rest }));
  if (missing.length) {
    const res = await wixData.bulkInsert(collection, missing, OPTS);
    if (res.errors && res.errors.length) throw new Error(`${collection}: ${res.errors[0].message}`);
    (await all(collection)).forEach((i) => { ids[i.title] = i._id; });
  }
  return ids;
}

async function media(folder, file, mimeType, mediaType) {
  const r = await mediaManager.importFile(folder, `${BASE}/${encodeURI(file)}`, {
    mediaOptions: { mimeType, mediaType },
    metadataOptions: { isPrivate: false, isVisitorUpload: false },
  });
  return r.fileUrl;
}

async function importConcert(c, pieces, ids) {
  const item = {
    title: c.slug, name: c.title, number: c.number === '' ? null : Number(c.number),
    date: new Date(c.date + 'T19:30:00Z'), dateLabel: c.dateLabel, status: c.status,
    soloists: c.soloists, programme: c.programme, notes: c.notes,
    venueText: c.venueText, conductorText: c.conductorText, importDone: false,
  };
  if (c.posterFile) item.poster = await media('/LCO archive/posters', c.posterFile, 'image/jpeg', 'image');
  if (c.programmeFile) item.programmePdf = await media('/LCO archive/programmes', c.programmeFile, 'application/pdf', 'document');
  const saved = await wixData.insert('Concerts', item, OPTS);
  if (c.venues.length) await wixData.insertReference('Concerts', 'venues', saved._id, c.venues.map((s) => ids.venues[s]), OPTS);
  if (c.conductors.length) await wixData.insertReference('Concerts', 'conductors', saved._id, c.conductors.map((s) => ids.conductors[s]), OPTS);
  const rows = pieces.map((p) => ({
    title: p.title, order: p.order, half: p.half === '' ? null : Number(p.half), note: p.note,
    composerText: p.composerText, concert: saved._id,
    composer: p.composer ? ids.composers[p.composer] : null,
    conductor: p.conductor ? ids.conductors[p.conductor] : null,
  }));
  if (rows.length) {
    const res = await wixData.bulkInsert('Pieces', rows, OPTS);
    if (res.errors && res.errors.length) throw new Error(`Pieces: ${res.errors[0].message}`);
  }
  await wixData.update('Concerts', { ...saved, importDone: true }, OPTS);
}

export const importBatch = webMethod(Permissions.Admin, async () => {
  const data = await (await fetch(`${BASE}/archive.json`)).json();
  const ids = {
    venues: await ensure('Venues', data.venues),
    conductors: await ensure('Conductors', data.conductors),
    composers: await ensure('Composers', data.composers),
  };
  // concerts already done / half done
  const existing = await all('Concerts');
  const done = new Set(existing.filter((i) => i.importDone).map((i) => i.title));
  for (const half of existing.filter((i) => !i.importDone)) {
    const ps = await wixData.query('Pieces').eq('concert', half._id).limit(1000).find(OPTS);
    if (ps.items.length) await wixData.bulkRemove('Pieces', ps.items.map((p) => p._id), OPTS);
    await wixData.remove('Concerts', half._id, OPTS);
  }
  const todo = data.concerts.filter((c) => !done.has(c.slug));
  const log = [];
  for (const c of todo.slice(0, BATCH)) {
    try {
      await importConcert(c, data.pieces.filter((p) => p.concert === c.slug), ids);
      log.push(`ok   ${c.date} ${c.title}`);
    } catch (e) {
      log.push(`FAIL ${c.date} ${c.title}: ${e.message}`);
    }
  }
  return { imported: log, remaining: Math.max(0, todo.length - BATCH) };
});
