# LCO website export

Everything needed to give every concert its own page on the LCO Wix site,
with linked collections for venues, conductors, composers and pieces.

## What's here

- `archive.json`: the data for the import, as five linked collections (below). No player lists.
- `concerts.json` / `concerts.csv` / `pieces.csv`: the same data flat, for checking in a spreadsheet.
- `posters/`: one web-sized JPG per concert (max 1600 px), named by date.
- `programmes/`: 46 programme PDFs, named by date.
- `importConcerts.web.js`: the Wix code that imports everything.
- `REVIEW.md`: a few points to check before going live.

Rebuild from the master spreadsheet with `Scripts/build_website_export.py` then `Scripts/build_normalised.py`.

## Collections to create in Wix CMS

Create them in this order (references need the target collection to exist). Use exactly these field keys.
The primary field (key `title`, label it "Slug") holds the slug, e.g. `2019-06-22-d-day-commemoration-concert`
or `thomas-payne`; the display name is in `name`. Fields not marked are Text. Set every collection's read permission to "Anyone".

**Venues**: `title` (primary, slug), `name`, `postcode`

**Conductors**: `title` (primary, slug), `name`

**Composers**: `title` (primary, slug), `name`, `surname`

**Concerts**: `title` (primary, slug), `name`, `number` (Number), `date` (Date and time), `dateLabel`, `status`
(Past / Upcoming / Cancelled), `soloists`, `programme` (one piece per line, for quick display), `notes`,
`venueText`, `conductorText`, `poster` (Image), `programmePdf` (Document),
`venues` (Multiple items reference → Venues), `conductors` (Multiple items reference → Conductors),
`importDone` (Boolean)

**Pieces**: `title` (primary, the work), `order` (Number), `half` (Number), `note`, `composerText`,
`concert` (Reference → Concerts), `composer` (Reference → Composers), `conductor` (Reference → Conductors)

## Import

1. Turn on Dev Mode, create `backend/importConcerts.web.js`, paste the file.
2. Click "Test function" on `importBatch`. The first run creates the 20 venues, 10 conductors and
   96 composers, then 6 concerts with their pieces. Run again until `remaining` is 0 (about 10 runs).
   Re-running never duplicates; a concert that failed halfway is cleaned up and redone.
3. Delete the backend file when done. The files now live on Wix.

## Pages

- Concert page: dynamic item page on Concerts, URL `/concerts/{title}` (the slug). Poster, details, a repeater of
  Pieces filtered by this concert and sorted by order, and a "Programme (PDF)" button.
- Optional: conductor and composer pages (`/conductors/{title}`, `/composers/{title}`) listing their pieces
  and concerts, and a concert list page sorted by date, newest first.
