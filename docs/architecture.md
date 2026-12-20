# WevsHistory - System Architecture

> **Status: V2 media and comparison features implemented.** The React + TypeScript + Vite application includes project, track, event, CSV/JSON/.wvh, showcase, photograph management, Wikimedia Commons search, Coincidence Window, timeline export, Polish/English UI, and browser-local storage features. Deployable static files are served by GitHub Pages; no account or project server is part of the architecture.

## 1. Purpose and guiding principles

WevsHistory is planned as a browser-based tool for comparing multiple histories on parallel tracks that share one time scale. A project might compare countries, cities, companies, communities, or historical themes. The app supplies the comparison and visualization tools; it is not intended to be a complete encyclopedia.

The architecture is designed around these principles:

1. **Keep user-created projects on the user's device.** Events and imported CSV/JSON files are processed in the browser.
2. **Do not require an account or application server.** The app should work as a static website.
3. **Let users keep and move their own data.** Provide file-based import and export.
4. **Prefer browser standards and a small set of libraries.** Avoid a server, database subscription, and unnecessary infrastructure.
5. **Represent both moments and periods.** A battle may be a dated event; a campaign or historical process may span a range of dates.
6. **Make uncertainty and sources visible.** A year-only date must not look like a complete date, and historical claims should have citations.
7. **Separate content from the visualization engine.** One reviewed example collection demonstrates the app; users can create or import other histories.
8. **Maintain complete Polish and English UI coverage.** Interface copy and controls are provided in both languages, while the selected language is stored only in the browser.

## 2. Architecture at a glance

```mermaid
flowchart LR
    subgraph Device["User's device - browser"]
        UI["React interface"]
        Logic["Timeline and domain logic"]
        DB[("IndexedDB<br/>projects, tracks, events")]
        Files["Local files<br/>CSV / JSON"]
        Export["Browser downloads<br/>CSV / JSON / SVG / PNG / PDF"]
        History["Reviewed example collections"]
        Later["GEDCOM import<br/>Phase 2"]

        UI <--> Logic
        Logic <--> DB
        Files --> Logic
        History --> Logic
        Later -.-> Logic
        Logic --> Export
    end

    Host["Static web host<br/>serves app files"]
    Host -->|"Downloads application code and static data"| UI
```

The browser is where the application runs and where user-created projects are processed. The host supplies the application files and reviewed example collections; it is not intended to receive or store users' projects. GEDCOM is a Phase 2 input, not a Phase 1 dependency.

The page header shows the `We vs History` wordmark. The full emblem is displayed on the desktop home screen beside the main heading and hidden on narrow screens. The browser favicon and Apple touch icon use the simplified circular profile-versus-Spartan asset with a transparent area outside the circle. Both files are copied to Vite's `public` directory so the production host serves them under `/WevsHistory/`.

The default public route is a bilingual product introduction. The existing application is available at `#/app`, and privacy, terms and licensing information are available at `#/privacy`, `#/terms` and `#/license`. Hash routes avoid server rewrite requirements on static GitHub Pages deployments and remain valid after refresh.

### What the diagram means

- **React interface:** the forms, buttons, filters, and timeline the user sees.
- **Timeline and domain logic:** the rules for dates, event ordering, importing, and exporting.
- **IndexedDB:** a browser-managed storage area for projects, tracks, and events.
- **Local files:** files the user chooses to import from their device.
- **Browser downloads:** files the app creates for the user to save.
- **Reviewed example collections:** read-only, source-cited history data delivered with the application.
- **GEDCOM import:** a future Phase 2 input for adding family history as a track.
- **Static web host:** a service that delivers the application files, like a shelf from which the browser downloads the app.

## 3. Proposed technology choices

| Technology | Planned role | In plain language |
|---|---|---|
| React | User interface | Builds the screen from reusable pieces, such as the event form and timeline. |
| TypeScript | Application code | Adds checks while developers write code, helping catch mismatched data and mistakes earlier. |
| Vite | Development and build tool | Starts the app locally and packages it into static files for publishing. It is not a production server for user data. |
| SVG | Timeline drawing | A browser-native way to draw shapes and text. Each event remains an individual selectable element, and the drawing can also be saved as an SVG file. |
| IndexedDB | Local data storage | A browser database suited to structured records and larger items such as photos. Data stays in that browser profile unless the user exports it. |
| `idb` | IndexedDB helper | A small library that makes the browser database easier to work with; it does not provide a remote database. |
| Papa Parse | CSV import/export | Handles CSV quoting, separators, and line breaks more reliably than ad-hoc string splitting. It runs in the browser. |
| GEDCOM parser (Phase 2: prototype [`@treeviz/gedcom-parser`](https://github.com/idavidka/gedcom-parser) first) | Genealogy import | Not required for Phase 1. In Phase 2, test browser bundling and encoding; keep [`read-gedcom`](https://github.com/arbre-app/read-gedcom) as a fallback. |
| jsPDF | PDF export | Creates a PDF file in the browser from the timeline output. |
| Vitest and React Testing Library | Automated tests | Check the data rules and user interface without publishing the app. |
| Cloudflare Pages | First static-hosting candidate | Publish the built files on a no-cost plan if its current limits and policies fit. The MVP should not need a user-data server or paid database. |
| `src/i18n.tsx` | UI language context | Provides Polish/English dictionaries and persists the selected language in local storage. |

**Recommended Phase 1 baseline:** React + TypeScript + Vite; SVG for parallel tracks; IndexedDB through `idb`; Papa Parse for CSV; Vitest and React Testing Library; jsPDF for PDF; and static hosting, with Cloudflare Pages as the first hosting candidate. Do not add a GEDCOM parser dependency until Phase 2. This combination avoids a custom backend and paid database, keeps project data processing in the browser, and uses common web tooling.

These are working recommendations, not dependencies already installed. Before implementation, check licenses, maintenance, browser behavior, and network activity. Confirm hosting terms and organizational policies before deployment. Test GEDCOM libraries only when planning Phase 2.

### 3.1 Phase 1 dependency assessment

The checked dependency versions in `apps/wevshistory/package-lock.json` are:

| Dependency | Version | License | Assessment |
|---|---:|---|---|
| `idb` | 8.0.4 | ISC | Use for Promise-based IndexedDB access. It targets modern Chrome, Edge, Firefox, Safari, and engines derived from them; Internet Explorer is unsupported. |
| Papa Parse | 5.7.1 | MIT | Use for browser-side CSV parsing and serialization. Verify Polish characters, separators, quotes, line breaks, and export encoding in the import/export tests. |
| jsPDF | 4.2.1 | MIT | Use for browser-generated PDF downloads. Optional rendering integrations remain optional and must be tested only if the implementation uses them. |

The dependencies are expected to execute in the browser and do not require a backend. `idb` only wraps browser storage; Papa Parse processes local file contents; jsPDF creates a local document. The app must still verify browser behavior and network activity in the manual quality checks:

- support the current stable versions of Chrome, Edge, Firefox, and Safari;
- treat unavailable or blocked IndexedDB as a save/read error and never report successful persistence when the transaction failed;
- explain that browser storage may be unavailable in private mode or evicted by browser policy;
- keep CSV/JSON import and PDF/PNG/CSV/JSON export local to the user's browser;
- re-check jsPDF bundle size and optional dependencies before PDF work is considered complete;
- do not install or evaluate GEDCOM parser packages in Phase 1. GEDCOM prototype work belongs to task 5.2.

## 4. Application layers

```mermaid
flowchart TB
    Person["User"]
    Components["1. Interface components<br/>Project / Track / Event / Comparison"]
    UseCases["2. Application actions<br/>Add track / Add event / Import / Export"]
    Rules["3. Domain rules<br/>Dates / Ranges / Track alignment / Validation"]
    Adapters["4. Browser adapters<br/>IndexedDB / File picker / Downloads"]
    Browser["5. Browser capabilities<br/>SVG / Blob / IndexedDB"]

    Person <--> Components
    Components --> UseCases
    UseCases --> Rules
    UseCases --> Adapters
    Adapters --> Browser
    Browser --> Adapters
    Adapters --> UseCases
    UseCases --> Components
```

The layers separate **what the user does** from **how the browser stores or exports data**. For example, the track editor should not need to know IndexedDB details; it asks the storage layer to save the project and displays any returned error.

### Layer responsibilities

1. **Interface components:** collect project, track, and event input and display the comparison, progress, and errors.
2. **Application actions:** coordinate a complete user action, such as importing a project file.
3. **Domain rules:** implement rules independent of the screen, such as validating date ranges and aligning tracks.
4. **Browser adapters:** provide a consistent way to use the file picker, local database, or download feature.
5. **Browser capabilities:** the standard features supplied by the user's browser.

## 5. Main functional areas

### 5.1 Event editing

The project editor creates tracks and adds events to them. A track represents a subject being compared, such as a country, city, company, community, or theme. The editor validates titles and dates and supports both single-date events and longer periods.

Each event belongs to a track and can include:

- a stable ID;
- a start date and optional end date;
- independent start/end date precision (year, year and month, or full date);
- title and description;
- category;
- source citation or URL, where applicable;
- optional media reference;
- provenance, such as user entry, curated collection, CSV/JSON import, or (in Phase 2) GEDCOM.

A project contains one or more tracks and their events. The initial prototype should make a two-track comparison easy to understand; support for additional tracks should be tested for readability rather than assumed to be unlimited. The exact data schema should be finalized before implementation and kept in shared TypeScript types.

### 5.2 Timeline visualization

The comparison view draws each track as a separate lane on one shared horizontal time axis. Events on different tracks that happened at the same time line up vertically, making comparison immediate. A point event is drawn as a marker; a period is drawn as a bar from its start to end date. Selecting either opens its details and source. Users can zoom and pan all tracks together.

Track-tinted lane backgrounds and matching markers in the chronological summary help identify each history without relying on color alone. Selecting an event draws a shared vertical guide at its start position when that position is visible; approximate dates retain their existing approximate positions. The details appear before the chronological summary and the selection can be cleared. The guide follows the shared zoom and pan and is omitted when its event or start position is hidden.

The selection guide is rendered as a solid red line underneath lane labels and event text. Events that start or span within 48 SVG pixels of the guide in either direction receive a red emphasis halo. Track lanes retain directional arrows at their ends. The small vertical line at each lane origin is omitted. At widths of 760px and below, the lane label column is reduced and track names are shortened so the timeline keeps more horizontal space.

The chronological summary mirrors the visualization as a structured list. Each row has separate date, track, and event columns; this keeps provenance visible even for densely populated timelines and remains readable on narrow screens.

Track visibility and merging are editor operations, not changes to the stored project data unless the user confirms a merge. A hidden track is filtered only from the rendered timeline and remains available in the editor. Merging creates a new track with the combined events and removes the selected source tracks from the project; event IDs, dates, precision and sources remain unchanged.

Timeline labels are allocated in collision-aware rows within each track lane. Long titles are shortened for SVG display, label boxes are clamped to the plot area, and leader lines remain attached to the event's start point or period start. Text uses a surface-colored halo to preserve readability over tracks and period bands.

High zoom levels use fine incremental steps and daily/monthly grid resolution. Dense periods such as a short war campaign can be magnified to reveal individual months or dates without changing the underlying shared time scale.

A track can be selected as the leading track. In that mode, the timeline scale is defined by its first and last event and cannot pan beyond the resulting range. Panning is always clamped to the exact zoomed scale, and events outside the current viewport are omitted from SVG layout so they cannot pull edge-clamped labels into the visible plot.

The track editor keeps each track compact by wrapping its event actions in a native collapsed disclosure. The disclosure reports the event count and expands independently, so large imported tracks do not push later track controls below a long list of events.

Track identity must not rely on color alone; use labels and accessible descriptions as well. Partial dates should retain their precision. An event known only to have happened in 1980 must not silently be treated as January 1, 1980. Unknown or approximate start/end dates must be visually distinguishable from exact dates.

### 5.3 Local persistence

IndexedDB stores the user's comparison projects, tracks, and events in the browser.

```mermaid
flowchart LR
    Form["User edits a project or track"] --> App["Application validates project data"]
    App -->|"valid project"| DB[("IndexedDB")]
    DB -->|"saved"| UI["Updated comparison"]
    DB -->|"storage error"| Error["Visible error message"]
```

The app must handle a browser that blocks storage, a full storage quota, or a failed database operation. It must not report a successful save if the data was not saved.

**Important:** browser storage is local to a browser profile. Clearing site data, using another device, or using another browser may make a project unavailable. Exported backups are therefore important.

### 5.4 CSV and JSON import/export

Importing a CSV or JSON project is a staged process: choose a local file, parse it in the browser, validate its tracks and events, show a preview and errors, then apply it only after the user confirms.

CSV remains the project-data compatibility format and deliberately does not serialize local photograph binaries. JSON format 1 remains accepted unchanged. JSON format 2 is an additive media-aware format that carries `mediaIds`, media metadata and remote image URLs. Local `Blob` binaries are never embedded as Base64 in JSON.

Full project backups use the `.wvh` archive format. A `.wvh` file is a ZIP-compatible archive containing `project.json` and a `media/` directory for JPG/PNG binaries. Remote media remains represented by URLs and attribution metadata. The importer validates archive size, entry paths, MIME types, 5 MB local-image limits, duplicate IDs, missing files and event-to-media references before previewing the project.

The import format is defined by the application's export output: use a downloaded JSON or CSV file as the template. `trackSubjectType` is not an import field and extra legacy columns are ignored; the canonical import fields remain project metadata, track appearance and sort settings, events, precisions, and sources.

```mermaid
flowchart LR
    Pick["Choose local file"] --> Read["Read in browser"]
    Read --> Parse["Parse CSV or JSON"]
    Parse --> Validate["Validate fields and schema"]
    Validate --> Preview["Show preview and issues"]
    Preview -->|"User confirms"| Apply["Apply import"]
    Preview -->|"Invalid file or cancel"| Keep["Keep current data unchanged"]
    Apply --> DB[("IndexedDB")]
```

Exports are created as browser downloads. The app should not upload the exported file.

**Recommended import behavior:** let users create a new project from an imported file or explicitly add imported tracks to an existing project. Preview the changes, flag duplicate or conflicting records, and never overwrite a track or event silently. If a replace option is offered, require a clear warning and confirmation. A failed or cancelled import must leave existing projects unchanged.

Phase 1 CSV/JSON files should contain project metadata, tracks, point events, date ranges, and source citations. Rich media is not required for the comparison MVP; if media is added later, clearly distinguish a data export from a complete media backup.

#### 5.4.1 Versioned data format

The canonical JSON format version is `1`. A JSON export must contain `dataFormat: 1` and a `project` object. Project fields use stable IDs, ISO-like date strings, and independent date precision values:

- project: `id`, `title`, optional `description`, `createdAt`, `updatedAt`, and `tracks`;
- track: `id`, `title`, six-digit hex `color`, supported `fontFamily`, `bold` and `italic` flags, `sortOrder`, and `events`;
- event: `id`, `trackId`, `title`, optional `description` and `category`, `sources`, `startDate`, `startDatePrecision`, and optional `endDate`/`endDatePrecision`;
- precision: `year`, `month`, or `day`;
- sources: each source contains `citation` and optional `url` and `license`.

The CSV format is also version `1`. The ordered headers are declared by `CSV_COLUMNS` in `src/types/dataSchema.ts`, including optional `trackColor`, `trackFontFamily`, `trackBold`, and `trackItalic` fields. One row represents one event source. An event with no source has one row with empty source fields; an event with multiple sources has multiple rows. Project and track fields repeat on every row. Blank optional fields are represented as empty CSV cells, never as an invented date or text.

`trackSubjectType` / `subjectType` is not part of the implemented data format. It may appear in older planning documents or third-party spreadsheets, but the application currently determines a track's subject from its title and events rather than storing a separate subject category. Unknown or extra CSV columns are ignored; the canonical track fields remain `id`, `title`, `sortOrder`, appearance settings, and `events`.

Track colors are stored as six-digit hexadecimal values, editable in the track panel, and included in JSON and CSV exports. Files that omit a track color receive a distinct default color for their track order. Track typography is editable per track and included in both export formats. The five supported font choices are Arial, Verdana, Tahoma, Trebuchet MS, and Georgia. JSON uses boolean `bold` and `italic` values; CSV uses `true` or `false`. Older files without font settings default to Arial and to bold, normal, then italic styling by track order.

Backward compatibility rules:

- the importer accepts only schema/data-format versions it can interpret safely;
- unknown future major versions are rejected with a clear version error;
- missing optional fields such as descriptions, categories, subject types, track appearance, source URLs/licenses, and event end fields remain unset or use the documented default for visual-only settings;
- legacy records may omit `endDate` and `endDatePrecision`; they must never gain an invented end date;
- required IDs are assigned by the importer only when importing an older file that intentionally has no IDs; the file preview must identify this change;
- unknown fields are ignored and retained nowhere, rather than silently interpreted;
- imports are previewed and applied only after user confirmation; failed or cancelled imports leave existing projects unchanged;
- exported files remain self-describing and include the format version even if all optional fields are blank.

### 5.5 Media assets

An event may reference multiple `MediaAsset` objects through optional `mediaIds`. Local assets keep their JPG/PNG `Blob` in the dedicated IndexedDB `media` object store; remote assets keep only URL and attribution metadata. Repository operations support create, read, update and orphan-safe deletion. Event updates and deletions remove only media references that no remaining event uses.

The timeline shows a small photograph indicator, normally a thumbnail for the primary image, a `+N` marker for additional photographs, or only an icon in icon mode/highly zoomed-out views. The active photo mode is stored only in the browser. Missing images and unavailable remote URLs use a graceful fallback.

Wikimedia Commons search uses the official Commons API directly from the browser. It sends only user-entered search keywords, never project or event data. Search results provide thumbnails and attribution fields; attaching a result creates a remote media asset that preserves its image URL, Commons file page, author/credit and license. Search is optional and the app remains usable offline or if Commons is unavailable.

Ready-made showcase collections contain optional localized track/project fields and reviewed remote media metadata. English and Polish names are selected according to the current UI language. Commons assets are not downloaded into IndexedDB unless a user explicitly exports or imports a local copy; the showcase keeps remote references.

### 5.6 Coincidence Window

The Coincidence Window is computed at render time from existing `TimelineEvent` records. The pure `findCoincidentEvents(events, anchor, options)` utility supports exact date overlap, intersecting periods and configurable 1/5/10-year temporal proximity. It preserves the existing year/month/day precision model and returns the match type, temporal distance and track ID.

The UI opens on event selection and remains anchored to the selected date. It groups results by track, can scope results to all or currently visible tracks, and supports selecting a result to move the timeline viewport and open event details.

### 5.7 GEDCOM import

**Phase 2 only:** GEDCOM import reads a `.ged` file selected from the user's device and adds selected family-history events as a track that can be compared with other tracks. Parsing and conversion should happen in the browser. GEDCOM is not a Phase 1 dependency or release requirement.

When Phase 2 is planned, prototype **[`@treeviz/gedcom-parser`](https://github.com/idavidka/gedcom-parser)** first because the feature needs a focal person and relationship filters. Keep [`read-gedcom`](https://github.com/arbre-app/read-gedcom) as a fallback if representative-file tests reveal bundling or encoding problems. The TreeViz parser documents relationship helpers, browser use, and GEDCOM 5.5, 5.5.1, and 7 support; these claims still require validation against real files.

Do not add either parser to Phase 1. Before adopting one for Phase 2:

- Confirm that Vite can bundle it without pulling unnecessary command-line code into the application.
- Test file character encodings, especially older GEDCOM exports; do not assume `File.text()` correctly decodes every file.
- Test the required ancestor/descendant filters, dates, family relationships, and malformed-file behavior.
- Keep imported data in the browser and verify that the parser does not make network requests.

| Candidate | Strengths | Trade-offs for WevsHistory |
|---|---|---|
| [`@treeviz/gedcom-parser`](https://github.com/idavidka/gedcom-parser) | Browser and TypeScript support; GEDCOM 5.5/5.5.1/7 support; built-in people and relationship helpers; actively updated. | More dependencies and a larger feature surface; text decoding and final Vite bundle need testing. |
| [`read-gedcom`](https://github.com/arbre-app/read-gedcom) | MIT-licensed, zero runtime dependencies, under 20 KB gzipped according to its project, TypeScript, browser support, broad character-encoding detection, and tolerant parsing. | Latest published version is 0.3.2 from 2022; family relationship filtering would need more application code. |
| [`@kleiobase/gedcom-converter`](https://github.com/KleioBase/gedcom-converter) | TypeScript, MIT-licensed, structured diagnostics, and parsing/conversion for GEDCOM 5.5, 5.5.1, and 7.0.18. | Primarily a version-conversion library; browser support and relationship-query ergonomics are less established for this app. |

**Phase 2 recommendation:** start a browser prototype with `@treeviz/gedcom-parser`; use `read-gedcom` if the prototype fails bundle, encoding, or real-file checks. GEDCOM 5.5, 5.5.1, and 7 support must be validated with representative files.

The supported standards are listed at the [official GEDCOM specifications site](https://gedcom.io/specs/). The parser's support claims describe its documented capabilities, not a guarantee that every genealogy export will parse without issues.

```mermaid
flowchart TD
    File["Local .ged file"] --> Parse["GEDCOM parser in browser"]
    Parse --> People["People and family relationships"]
    People --> Select["Choose focal person"]
    Select --> Scope["Choose relationship scope"]
    Scope --> Events["Convert supported dates and life events"]
    Events --> Warning{"More than 50 people OR generated events?"}
    Warning -->|"Yes"| Review["Show warning and summary"]
    Warning -->|"No"| Preview["Preview events"]
    Review --> Preview
    Preview --> Confirm["User confirms"]
    Confirm --> Local["Save to local IndexedDB"]
```

The parser should extract the fields identified in the PRD, including names and birth, marriage, and death events. Unsupported or incomplete dates must be reported or represented as uncertain, not guessed.

**Phase 2 warning recommendation:** show a warning if the selected GEDCOM file contains more than 50 people **or** the chosen import would create more than 50 timeline events. Explain both counts in the preview and let the user continue or cancel.

### 5.6 Showcase collections and historical data

Phase 1 is a comparison engine, not a complete built-in history encyclopedia. Ship carefully scoped, source-cited example collections as static JSON so users can try the comparison immediately. The initial catalog includes discoveries, music and art, modern Polish history, and world wars. Users should also be able to create their own tracks and import other histories using CSV/JSON. Do not promise ready-made datasets for every country, company, city, religion, war, or current event.

Ready-made showcases now include Polish and English project and track names. The language switch updates these names and the existing UI strings. English and Polish showcase metadata is bundled in the static JSON, so no external translation request is made. Each showcase can include reviewed remote Wikimedia Commons media references; a remote asset is stored as URL and attribution metadata rather than as a downloaded binary.

#### Start screen and example comparisons

On launch, show a start screen with reviewed comparison cards and clear actions to open a collection, create a blank project, or import a project. Each card shows the topic, time period, track count, and last-reviewed date. The initial catalog remains small and source-cited; additional collections should be added only after their scope and review process are defined.

The published example is read-only. Users can make a separate local copy and edit it as their own project. Publishing a newer example collection must not silently overwrite an existing local copy.

The static collection manifest should identify the collection and version and provide the title, scope, time period, and last-reviewed date used by the start-screen card.

#### Correction proposals

A correction action on a published event creates a small proposal file, not an update to the published collection:

```mermaid
flowchart LR
    Public["Versioned public example"] --> Browse["Start screen / comparison"]
    Browse --> Suggest["Suggest correction"]
    Suggest --> Preview["Preview selected change"]
    Preview --> Download["Download correction JSON"]
    Download --> User["User chooses whether to send it"]
    User --> Admin["Maintainer reviews source and proposal"]
    Admin -->|"Accepted"| Dataset["Update versioned static JSON"]
    Dataset --> Release["Publish a new app release"]
    Release --> Public
```

The correction JSON should include only the dataset ID and version, event ID, proposed field changes, a short reason, and source references. It must not include the user's full project, unrelated tracks, or personal data. Show the complete file contents before export; do not send it to a server automatically. The user manually sends the downloaded file through a designated administrator contact channel.

#### 5.6.1 Manual showcase maintainer process

1. Preserve the submitted correction proposal and its event/dataset IDs.
2. A human maintainer verifies each claim against the cited sources and records the review date and reviewer.
3. Rejected proposals remain unchanged in the public dataset and receive no automatic feedback channel.
4. Accepted proposals update only the versioned static showcase JSON, with a new dataset or collection version and updated review date.
5. The maintainer runs the MVP tests and builds the app, then publishes the static files as a normal release.
6. Opening or copying a showcase must never mutate the published collection or existing local copies.

AI-assisted editorial drafting is optional and is never the factual source. It may only help draft prose after sources are supplied, and a human reviewer must approve the claims before publication.

Example shape:

```json
{
  "datasetId": "featured-example",
  "datasetVersion": "1.0.0",
  "eventId": "event-123",
  "proposedChanges": {
    "startDate": "1942"
  },
  "reason": "The cited source gives a different year.",
  "sources": [
    {
      "url": "https://example.org/reference",
      "citation": "Title, author, publication date, page."
    }
  ]
}
```

Do not include a project ID, unrelated events or tracks, user identity, or contact details by default.

The maintainer checks the evidence and reuse rights before changing the bundled static JSON. Accepted changes receive an updated review date and dataset version, then reach users with a normal static release. A suggestion never directly edits the published collection.

#### Dataset options

| Option | Cost | Benefits | Risks and limitations |
|---|---|---|---|
| Manually curated, source-cited JSON | No API fee; editorial research and review take time. | Best control over accuracy, scope, wording, and coverage of the chosen comparison. Simple, reliable, and works offline. | Needs a person to research, review, and update the data. |
| Wikidata as a source of candidate facts | Structured data is CC0. Public query service has usage limits, not a per-event product fee. | Broad coverage, machine-readable dates, identifiers, and links to references. Good for generating a candidate list. | Coverage and quality vary; some entries have incomplete dates or weak references. Public query service limits and availability can change. |
| Europeana metadata | Metadata is CC0; Europeana asks for attribution to its data providers and aggregators. | Useful for finding related objects, images, and collection records that add context. | It is a cultural-heritage metadata source, not a ready-made, balanced timeline of historical events. Rights for linked digital objects are separate and vary. |
| A third-party curated event dataset | Depends on the dataset's license and terms. | May provide summaries and an initial event list more quickly. | Verify accuracy, coverage, license, attribution, update policy, and whether redistribution in the app is permitted before using it. |
| AI-generated event list | Model/API usage may be inexpensive, but review is still required. | Can suggest candidates, categories, or draft short descriptions. | AI can invent or distort dates, events, and citations. It is not a trustworthy factual source by itself. |

#### Recommended approach

For Phase 1, use a **small catalog of reviewed JSON showcase collections**, rather than asking a live external service for events whenever a user opens the app:

```mermaid
flowchart LR
    WD["Wikidata or reputable references"] --> Candidates["Candidate facts"]
    Candidates --> Review["Human checks date, meaning, and source"]
    Review --> Dataset["Versioned showcase-tracks.json"]
    Dataset --> Build["Static application build"]
    Build --> Browser["Timeline works without a data API"]
```

#### What does this open decision mean?

This is not one technical choice. It is four practical questions about the reference events WevsHistory will show:

| Question | Plain-language meaning | MVP recommendation |
|---|---|---|
| **Sources** | Where do the event dates and facts come from? | Use Wikidata to find candidate facts, then check important facts against the linked references or other reputable sources. |
| **Licensing** | Are we allowed to publish the facts, descriptions, and pictures in our app? | Prefer structured facts published as CC0, write our own short descriptions, and keep a source link and license note for every record. Do not copy article text or images unless their reuse terms are followed. |
| **Initial content** | Which examples should appear when the app first launches? | Start with four scoped, human-reviewed comparisons: discoveries, music and art, modern Polish history, and world wars. The app should let users build other topics from their own data. |
| **Updates** | Who corrects or adds example events, and how do users receive changes? | Edit the checked-in JSON collection, review the change, then publish a new static app release. User-created projects remain separate. |

In short: this decision sets **the source, reuse permissions, first event list, and maintenance routine**. It does not mean building a live historical-data server.

Each example event belongs to a track. A record should keep enough information for a future editor to check it and should support both a point event and a period:

```json
{
  "id": "example-event",
  "trackId": "example-country",
  "startDate": "1941",
  "endDate": "1942",
  "startDatePrecision": "year",
  "endDatePrecision": "year",
  "title": "Example historical period",
  "summary": "A short, sourced description.",
  "sourceUrl": "https://example.org/source",
  "license": "CC0",
  "reviewedAt": "2026-12-07"
}
```

Endpoint precision prevents a year-only date from looking like a precise day. `trackId` connects the event to the history being compared. `sourceUrl` lets a reviewer trace the fact, `license` records reuse terms, and `reviewedAt` records when a person last checked it. This is a template, not a real historical record.

**Current events are not part of Phase 1.** A later current-events collection—for example, coverage of Ukraine or Myanmar—must be treated as an editorial snapshot, not an unreviewed live feed. Each update needs a visible "last reviewed" date, linked sources, and a documented human review process. Conflict coverage must distinguish established facts from uncertainty and interpretation.

Wikidata's structured data is published under [CC0](https://www.wikidata.org/wiki/Wikidata:Licensing), but its [query service](https://www.wikidata.org/wiki/Wikidata:SPARQL_query_service/API) is rate-limited and queries have a 60-second timeout. Limits and service behavior can change. Use it, if selected, during editorial curation or a controlled dataset update—not as a per-user runtime dependency. Preserve a source URL or Wikidata ID for each record, along with date precision, category, and review status.

Europeana's [metadata guidelines](https://www.europeana.eu/en/rights/usage-guidelines-for-metadata) say that its metadata is CC0 and request attribution to data providers and aggregators. Rights for linked digital objects are separate and vary.

Do not copy Wikipedia article prose into event descriptions without following its [attribution and share-alike requirements](https://meta.wikimedia.org/wiki/Terms_of_use/Creative_Commons_4.0/en). Facts and prose have different licensing considerations; image licenses must be checked separately.

#### Is AI needed for historical content?

AI is not needed in the running Phase 1 app. If used as an optional editorial aid, it can **draft and organize** content but must not be the authority for historical facts. A safe workflow is:

1. Select candidate facts from Wikidata or reputable published sources.
2. Ask AI to draft a short description using only those supplied facts and references.
3. Have a person verify the date, wording, source, and category.
4. Save only reviewed entries in the versioned static dataset.

This use of AI is a content-authoring aid. It does not need to be called by the running app and must never receive user-created project data.

#### Illustrative AI costs

As of **December 7, 2026**, public API pricing is token-based and can change. For an illustration, assume one short draft uses **3,000 input tokens** (facts and source notes) and **600 output tokens**:

| Example model | Example token prices | Approximate cost per draft | Approximate cost for 1,000 drafts |
|---|---|---:|---:|
| [OpenAI GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) | $0.75 / million input tokens; $4.50 / million output tokens | $0.00495 | $4.95 |
| [Anthropic Claude Haiku 5.5](https://platform.claude.com/docs/en/about-claude/pricing) (prompt up to 100,000 tokens) | $0.10 / million input tokens; $0.50 / million output tokens | $0.00060 | $0.60 |

These are illustrative model charges only, based on the linked pricing pages checked on December 7, 2026; retries, longer source material, web-search tools, taxes, and human review are not included. A one-time batch of reviewed descriptions could therefore have a low API cost. Ongoing AI generation for users creates a recurring cost that scales with usage.

**Do not call a paid AI API directly from the browser:** that would expose the API key. A production integration needs a protected server-side function or a provider-supported secure flow, adds operational work, and sends at least the submitted prompt to an external provider. That conflicts with the MVP's local-only privacy promise if prompts contain users' personal events. Keep personalized AI narratives out of the MVP unless privacy, consent, retention, and pricing are explicitly redesigned. For example, OpenAI states that API business data is not used for model training by default, but an API request is still processed by an external service; see its [API data usage policy](https://openai.com/policies/api-data-usage-policies/).

### 5.8 Visualization export

The shared-scale, multi-track SVG comparison is the source for visual exports:

```mermaid
flowchart LR
    Timeline["Rendered SVG timeline"] --> SVG["Download SVG"]
    Timeline --> Rasterize["Browser converts drawing to pixels"]
    Rasterize --> PNG["Download PNG<br/>72 or 300 DPI target"]
    Timeline --> PDF["jsPDF creates PDF"]
```

Export quality depends on the output dimensions and intended print size, not only a DPI label. **Recommendation:** keep SVG/PDF as scalable, vector-oriented outputs; provide a screen-sized PNG and a print PNG generated from a documented physical page size. Use A4 landscape as the initial print-size candidate, then verify that long timelines remain readable before treating it as final. Define the matching pixel dimensions for the selected DPI and verify sample printouts. Errors during generation or download must be shown to the user.

## 6. Data model overview

The following is a conceptual model, not a final implementation schema:

```mermaid
classDiagram
    class ComparisonProject {
        id
        title
        description
        createdAt
    }

    class Track {
        id
        projectId
        title
        description
        sortOrder
    }

    class TimelineEvent {
        id
        trackId
        title
        description
        startDate
        endDate
        startDatePrecision
        endDatePrecision
        category
        sourceUrl
        sourceCitation
        license
        reviewedAt
    }

    ComparisonProject "1" --> "1..*" Track : contains
    Track "1" --> "0..*" TimelineEvent : contains
```

| Record | Purpose | Planned location |
|---|---|---|
| Comparison project | A named comparison and its settings | IndexedDB |
| Track | One history being compared, such as a country, city, company, or theme | IndexedDB or a reviewed static collection |
| Timeline event | A sourced moment or period within a track | IndexedDB or a reviewed static collection |

Example collections are read-only and bundled with the app; user-created projects stay separate. In Phase 2, GEDCOM content should be converted into a new track only after the user reviews and confirms the import.

## 7. Data boundaries and privacy

```mermaid
flowchart LR
    subgraph Local["Inside the user's browser"]
        Project["User-created projects"]
        CSV["Imported CSV / JSON"]
        LocalDB[("IndexedDB")]
        Project --> LocalDB
        CSV --> Project
        Ged["GEDCOM (Phase 2)"] --> Parser["Local GEDCOM parsing"]
        Parser --> Project
    end

    Static["Static hosting provider"]
    Static -->|"Serves app code and bundled historical data"| Local
    Local -->|"Only when the user explicitly exports"| Download["File saved by the user"]
```

### MVP privacy requirements

- No registration, login, account, cloud sync, or server-side project database.
- Do not upload user-created projects or imported CSV/JSON files. In Phase 2, do not upload GEDCOM files.
- Public example collections are downloaded from static hosting to the browser; this is separate from uploading user data.
- Correction proposals are exported as local files only after preview and user action. The app does not transmit them; manually sending one is an explicit exception in which only the selected proposal leaves the device.
- Bundle required runtime libraries with the application rather than loading them from third-party CDNs.
- Avoid analytics or telemetry that could reveal user-entered content.
- Give a clear warning before any future feature sends a file to a print provider or other external service.
- Confirm actual network behavior in a browser inspection before claiming that user data never leaves the device.

The static website host will receive ordinary requests for application files. This is different from receiving the user's event data, but hosting-provider logs and applicable privacy policies still need review.

### Future AI feature

The Phase 1 product does not need runtime AI. If a future feature proposes AI-assisted interpretation or writing, do not send user-created projects to an external service by default. Define explicit consent, exactly what data is sent, provider costs, retention, and a local or opt-in alternative first.

## 8. Hosting and delivery

```mermaid
flowchart LR
    Developer["Developer changes source"] --> Git["Git repository"]
    Git --> Build["Vite production build"]
    Build --> StaticFiles["HTML / CSS / JS / historical JSON"]
    StaticFiles --> Host["Static hosting"]
    Host --> Browser["User's browser"]
```

The proposed deployment publishes the static build to Cloudflare Pages. Use a no-cost static-hosting plan if its current limits, terms, project visibility, and organizational policies fit; no server function, user database, or secret key should be needed for the MVP. Do not buy a custom domain just for the MVP; it is optional and may have a separate cost. Verify the actual provider terms before deployment.

## 9. Errors and recovery

The interface should distinguish between errors so users know what happened and what they can do next.

| Situation | Expected behavior |
|---|---|
| Invalid date or missing required field | Keep the form open, identify the field, and explain how to fix it. |
| Unsupported or malformed import file | Show a useful error; do not change existing events. |
| User cancels import | Close the flow and preserve current data. |
| IndexedDB unavailable or save fails | State clearly that the change was not saved; do not show a success state. |
| Photo is too large or wrong type | Explain the JPG/PNG and 5 MB limits. |
| Unsupported or approximate date | Explain the uncertainty; do not invent precision. |
| PNG/PDF generation fails | Keep the timeline intact and offer a retry. |

## 10. Testing and verification

Tests should verify user-visible behavior and important data rules:

- date parsing, ordering, and preservation of date precision;
- event validation and create/edit/delete behavior;
- local persistence, including failures and browser storage limits;
- CSV/JSON validation and round-trip behavior;
- track ordering, shared time-axis alignment, point events, and date-range rendering;
- source citations and date-precision display;
- GEDCOM parsing, relationship filtering, and warnings (Phase 2 only);
- timeline rendering, keyboard interaction, and responsive layout;
- SVG, PNG, and PDF output;
- network inspection confirming that user data and imported files are not uploaded.

Automated tests can catch software mistakes, but they do not prove privacy by themselves. Review browser network requests and the deployed app configuration as part of release checks.

## 11. Proposed implementation order

1. Confirm the Phase 1 comparison scope, shared track model, date-range rules, and first showcase topic.
2. Build the React/TypeScript/Vite shell and project/track/event model.
3. Implement the shared-scale, multi-track SVG comparison.
4. Add IndexedDB and CSV/JSON project import/export.
5. Add one reviewed, source-cited static showcase collection.
6. Add PNG/PDF export and print layout.
7. Test privacy, accessibility, usability, and static deployment.
8. Plan GEDCOM parser evaluation and family-history tracks for Phase 2.

GEDCOM belongs to Phase 2. Additional example collections, current-events snapshots, media archives, and print-partner integration should follow the comparison MVP and require separate scope, source, privacy, and cost decisions.

## 12. Recommendations and decisions to confirm

The recommendations below provide a practical, low-cost starting point. They are not claims that the application is already implemented, and items marked for confirmation should be agreed before the related feature is built.

| Area | Recommended starting point | Confirm or validate before implementation |
|---|---|---|
| Product model | A project contains multiple history tracks on one shared scale; events may be points or date ranges. | Test clarity with at least two contrasting tracks and long periods. |
| Phase 1 content | One carefully scoped, source-cited static showcase; users create/import other histories with CSV/JSON. | Select the showcase after testing; do not promise a full historical encyclopedia. |
| Current events | No live news feed in Phase 1. | Later snapshots require sources, review dates, uncertainty labels, and a sustainable editorial update process. |
| GEDCOM | Phase 2 only. Prototype `@treeviz/gedcom-parser`; use `read-gedcom` if real-file, encoding, or bundling tests fail. | Validate with representative files when Phase 2 is planned. |
| CSV/JSON import | Import a new project or add tracks explicitly; preview conflicts and never overwrite silently. | Decide duplicate/conflict presentation. |
| Application stack | React + TypeScript + Vite, SVG, IndexedDB with `idb`, Papa Parse, Vitest + React Testing Library, and jsPDF. | Review licenses and browser support before implementation. |
| Hosting and privacy | Static hosting; no account, project-data backend, cloud sync, analytics, or runtime AI in Phase 1. | Verify provider terms, organizational policies, and deployed network behavior. |
| AI | Not required in the running product. Optional editorial drafts need source citations and human review; never send user projects to AI by default. | Revisit only with explicit consent, privacy, retention, cost, and secure-integration decisions. |
| Print and visual export | Use SVG/PDF for scalable output and PNG based on actual physical dimensions. A4 landscape is an initial print-size candidate. | Test readability and pixel dimensions. |
| Print partner | Do not integrate one in Phase 1; any later transfer must be a separate, user-initiated action. | Select a partner and document exactly what data it receives before integration. |
