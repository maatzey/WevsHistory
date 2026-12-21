# Managing timetrack showcase files

## Where files are loaded

Place CSV files in `apps/wevshistory/showcases/csv/`.

During `npm run build` or `npm run dev`, `scripts/build-showcases.cjs`:

1. Loads the four existing JSON showcases.
2. Loads every `*.csv` file in the CSV folder except files starting with `_`.
3. Validates the required columns and event data.
4. Replaces a showcase with the same `projectId`.
5. Appends CSV showcases with a new `projectId`.
6. Generates `src/data/showcases.generated.json`.

The result is bundled statically. The browser does not upload or update showcase files.

## Required columns

Every CSV file must contain:

- `showcaseId`
- `projectTitle`
- `trackId`
- `trackTitle`
- `eventId`
- `eventTitle`
- `eventStartDate`
- `eventStartDatePrecision`

`eventStartDatePrecision` must be `year`, `month`, or `day`.

## Localization columns

Use the following Polish/English fields:

- `projectTitle`, `projectTitlePl`, `projectTitleEn`
- `topic`, `topicPl`, `topicEn`
- `period`, `periodPl`, `periodEn`
- `scope`, `scopePl`, `scopeEn`
- `trackTitle`, `trackTitlePl`, `trackTitleEn`
- `eventTitle`, `eventTitlePl`, `eventTitleEn`
- `eventDescription`, `eventDescriptionPl`, `eventDescriptionEn`
- `eventCategory`, `eventCategoryPl`, `eventCategoryEn`

If a localized value is omitted, the builder uses its neutral fallback column. A separate description may therefore be provided once and reused in both languages.

## Photo coverage in built-in showcases

The reviewed JSON showcases should contain at least 20 unique Creative Commons or public-domain media assets and at least 20 event assignments with media IDs. Run the app tests before publishing a showcase update. The media coverage test rejects dangling `mediaIds` and prevents the total from dropping below the minimum.

When enriching a built-in showcase with the enrichment script, clear previous `mediaIds` assignments before remapping events and verify every `Special:Redirect/file/...` URL returns an image before publishing.

## Media

For a remote photograph:

1. Set `mediaId` to a stable unique identifier.
2. Set `mediaUrl` to the image URL.
3. Optionally set caption, author, credit, license and source-page fields.
4. Set `mediaIsPrimary=true` when it should be the primary image.

Existing images may be attached through `mediaIds` using `|` separators, for example `photo-one|photo-two`.

## Updating or adding a timetrack

1. Edit an existing CSV or copy `_template.csv` under a new filename.
2. Set a stable `projectId`.
3. Change `showcaseId` when it should differ from `projectId`.
4. Add or edit event rows.
5. Run:

```powershell
npm.cmd run showcases:build --prefix .\apps\wevshistory
npm.cmd run build --prefix .\apps\wevshistory
```

6. Commit and push the CSV and generated JSON.

## What appears on the website

Every generated showcase appears in two places:

- On `#/app`, it appears on the start screen as a timetrack card.
- In the “add ready history” selector, it can be appended to the currently edited timeline.

Read-only users receive the showcase as a static copy. Editable users receive an independent copy with a new project ID.

The normal deployment or build has no runtime admin upload. Repository write access is the administrator permission model. GitHub Pages or CI serves only validated generated data.
