# LCO website export

Everything needed to give every concert its own page on the LCO Wix site.

## What's here

- `concerts.json` / `concerts.csv`: 56 concerts (55 numbered + the cancelled Mahler 4), newest first in the CSV. No player lists.
- `pieces.csv`: every piece, one row each (for a later "Pieces" collection or search, optional).
- `posters/`: one web-sized JPG per concert (max 1600 px), named by date.
- `programmes/`: 46 programme PDFs, named by date.
- `importConcerts.web.js`: the Wix code that imports everything.
- `REVIEW.md`: a few points to check before going live.

Rebuild everything from the master spreadsheet with `Scripts/build_website_export.py`.

## Why a script and not the CSV import

Wix's CSV import can only link images and documents that are already in the
Media Manager. So the files go up once by script instead: Wix's own
`importFile` fetches each poster and PDF from a public URL and stores it on Wix.

## Steps

1. **Host the files publicly for the import.** Put this folder in a public GitHub
   repository (e.g. `lco-archive`). Set `BASE` at the top of `importConcerts.web.js` to
   `https://raw.githubusercontent.com/<owner>/<repo>/main`.
2. **Create the collection** in Wix CMS, named `Concerts`, with these field keys:

   | Field key | Type |
   |---|---|
   | title | Text (primary) |
   | slug | Text |
   | number | Number |
   | date | Date and time |
   | dateLabel | Text |
   | status | Text (Past / Upcoming / Cancelled) |
   | venue | Text |
   | conductors | Text |
   | soloists | Text |
   | programme | Text (one piece per line, "Interval" between halves) |
   | notes | Text |
   | poster | Image |
   | programmePdf | Document |

   Set the collection permissions so anyone can read.
3. **Add the code:** turn on Dev Mode, create `backend/importConcerts.web.js`, paste the file.
4. **Run it:** use the "Test function" button on `importBatch`. Each run imports 6 concerts;
   run it again until `remaining` is 0 (about 10 runs). Re-running never duplicates.
5. **Design the pages:** add a dynamic item page for `Concerts` with URL `/concerts/{slug}`,
   connect the text fields, the poster image and a "Programme (PDF)" button linked to
   `programmePdf`. Optionally add a list page sorted by date, newest first.
6. **Tidy up:** delete the backend file, and make the GitHub repo private or delete it if you like.
   The files now live on Wix.
