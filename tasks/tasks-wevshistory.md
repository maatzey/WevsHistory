# WevsHistory Tasks

## Relevant Files

The executable React + TypeScript + Vite application lives in `apps/wevshistory/`; source paths below are relative to that directory unless stated otherwise. The working stack includes an SVG-rendered multi-track comparison, IndexedDB via `idb`, Papa Parse for CSV, Vitest and React Testing Library, jsPDF, and static hosting. Complete tasks 0-4 and 6-8 for Phase 1; task 5 is explicitly Phase 2 and must not block the first release. See [architecture.md](../docs/architecture.md) for recommendations and remaining decisions.

- `index.html` — web application entry point.
- `package.json`, `vite.config.ts`, `vitest.config.ts`, `tsconfig*.json` — project dependencies and configuration.
- `src/main.tsx` — React initialization and application mounting.
- `src/i18n.tsx` — Polish/English language context, persisted language choice, and UI translations.
- `src/App.tsx` — main application layout and view composition.
- `src/App.css`, `src/index.css` — workspace and global responsive styling.
- `src/App.test.tsx`, `src/test-setup.ts` — accessible shell behavior tests and test setup.
- `src/types/project.ts`, `track.ts`, `event.ts` — comparison-project, track, event, source, and date-precision types.
- `src/utils/date.ts` — parsing, sorting, and formatting full and partial dates.
- `src/utils/validation.ts` — validation for events and imported files.
- `src/components/TrackEditor.tsx` — track creation and editing.
- `src/components/EventForm.tsx` — event creation and editing within a track.
- `src/components/Timeline.tsx` — SVG timeline visualization and interactions.
- `src/components/ImportExportPanel.tsx` — file selection and import/export controls.
- `src/services/storage.ts` — local data persistence through IndexedDB and `idb`.
- `src/services/importExport.ts` — CSV/JSON import and export, and file validation.
- `src/services/projectArchive.ts` — `.wvh` project backup archive import/export and validation.
- `src/services/wikimediaCommons.ts` — direct browser API search for Wikimedia Commons photographs.
- `src/utils/coincidence.ts` — pure Coincidence Window matching engine.
- `src/utils/showcaseLocalization.ts` — Polish/English localization of ready-made showcase records.
- `src/services/gedcom.ts` — GEDCOM parsing and data mapping (Phase 2).
- `src/data/showcase-*.json` — built-in, reviewed, read-only showcase collections with sources. The Phase 1 catalog covers discoveries, music and art, modern Polish history, and world wars.
- `src/services/imageExport.ts` — SVG/PNG export and PDF generation through jsPDF.
- `src/utils/date.test.ts` — tests for date parsing, sorting, and formatting.
- `src/services/storage.test.ts` — tests for IndexedDB, reading, writing, and error handling.
- `src/services/importExport.test.ts` — tests for CSV/JSON validation and conversion.
- `src/services/gedcom.test.ts` — tests for GEDCOM parsing, relationships, and dates (Phase 2).
- `src/components/Timeline.test.tsx` — tests for SVG rendering and timeline interactions.
- `src/components/LandingPage.tsx` — bilingual public product introduction and actual-timeline preview.
- `src/components/LegalPage.tsx` — bilingual Privacy, Terms and License/Copyright pages.
- `src/components/SiteHeader.tsx`, `SiteFooter.tsx` — public-site navigation and legal/footer links.
- `COPYRIGHT.md` — conservative repository copyright status and unresolved owner licensing decision.
- `src/services/imageExport.test.ts` — tests for file generation and export error handling.

### Notes

- Tests should be placed alongside the module under test or in the project's chosen test directory.
- Run Vitest using the configured npm script, e.g. `npm test`; individual test files can be selected by path.
- Phase 1 libraries must run client-side; user-created projects must not be sent to them. GEDCOM is deferred to Phase 2.
- Requirements marked P2 or Later can be implemented after the comparison MVP.
- Do not add accounts, synchronization, or user-data uploads to a server; these are out of scope and conflict with the privacy assumption.
- Initial npm metadata reports ISC for `idb`, MIT for Papa Parse, and MIT for jsPDF. Browser compatibility and production client-side behavior still need verification before task 1.2 is complete.

## Instructions for Completing Tasks

After completing each sub-task, change its checkbox from `- [ ]` to `- [x]`. Update this file after every sub-task, not only after completing the parent task.

### Uruchamianie i zatrzymywanie aplikacji

- Uruchom serwer deweloperski z katalogu głównego:
  `npm.cmd run dev --prefix .\apps\wevshistory -- --host 127.0.0.1 --port 5173 --strictPort`
- Otwórz aplikację pod adresem: `http://127.0.0.1:5173/`
- Zatrzymaj serwer, naciskając `Ctrl+C` w terminalu uruchamiającym serwer.
- Możesz też uruchomić aplikację bezpośrednio z katalogu aplikacji:
  `cd .\apps\wevshistory`
  `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`

## Tasks

- [x] 0.0 Create a feature branch
  - [x] 0.1 Create and check out a branch for implementing the application, e.g. `feature/wevshistory-mvp`.

- [ ] 1.0 Establish the application foundation and architecture
  - [x] 1.1 Approve the working stack: React, TypeScript, Vite, SVG, IndexedDB (`idb`), Papa Parse, Vitest, and static hosting; document trade-offs and the no-backend assumption.
  - [x] 1.2 Check licenses, browser compatibility, and client-side operation for Phase 1 dependencies (`idb`, Papa Parse, and jsPDF). GEDCOM parser evaluation is deferred to task 5.2.
  - [x] 1.3 Scaffold a React + TypeScript project with Vite and configure the `dev`, `build`, `preview`, and `test` scripts.
  - [x] 1.4 Enable strict TypeScript checking; add path aliases only if they simplify the project structure.
  - [x] 1.5 Create the `components`, `data`, `services`, `types`, and `utils` directories and the `src/main.tsx` entry point.
  - [x] 1.6 Prepare a semantic React shell with a header, main content, accessible messages, a project/track editor, and the comparison view.
  - [x] 1.7 Define project, track, and event types; each event belongs to a track and has a title, description, source/citation, and optional category.
  - [x] 1.8 Support point events and periods with start/end dates and explicit precision for each endpoint; never invent missing dates.
  - [x] 1.9 Define a versioned project/track/event CSV and JSON schema and backward-compatibility rules.
  - [x] 1.10 Configure Vitest and React Testing Library and verify that a sample component test runs.
  - [x] 1.11 Add a production build and verify that the application can be served as static files.

- [ ] 2.0 Implement project, track, and event management
  - [x] 2.1 Implement pure TypeScript functions for project, track, event, and date-range validation, independent of React.
  - [x] 2.2 Build controlled React forms for creating/editing projects, tracks, and events, supporting both point dates and date ranges.
  - [x] 2.3 Validate the selected track, required fields, start/end date order, and date formats; show errors next to the relevant fields.
  - [x] 2.4 Support YYYY-MM-DD, year-only, and year-month precision independently for start and end dates; do not fill unknown parts with arbitrary values.
  - [x] 2.5 Add event categories and represent them with text or icons as well as color.
  - [x] 2.6 Add editing for events with stable IDs and verify that saving updates the existing event.
  - [x] 2.7 Add event deletion and update the project and comparison view.
  - [x] 2.8 Validate JPG/PNG media type and the 5 MB limit with clear file-read errors.
  - [x] 2.9 Preview event photographs and allow users to reorder, set primary, or remove them before saving.
  - [x] 2.10 Add Vitest tests for project/track/event validation, date ranges, and CRUD operations.
  - [x] 2.11 Add form component tests for saving, editing, validation errors, and accessible labels.

- [ ] 3.0 Build an interactive, responsive multi-track comparison
  - [x] 3.1 Implement shared time-scale calculations so every track aligns to the same dates; keep calculations separate from JSX.
  - [x] 3.2 Render each subject as a labeled SVG lane; draw point events as markers and date ranges as spans.
  - [x] 3.3 Display date precision and uncertainty for both endpoints without inventing exact dates.
  - [x] 3.4 Add synchronized panning and zooming across all tracks using pointer events.
  - [x] 3.5 Support selecting events by keyboard and touch; show details in an accessible panel or tooltip.
  - [x] 3.6 Add SVG labels for screen readers, visible focus, and alternatives to color-only communication.
  - [x] 3.7 Adapt the SVG for phones, tablets, and desktop screens; test overflow with many events.
  - [ ] 3.8 (Later, optional) Add a vertical or print-specific layout only if usability tests show the shared horizontal comparison is insufficient.
  - [x] 3.9 Add tests for track alignment, date/range positions, SVG rendering, synchronized zoom/panning, and accessible event selection.
  - [x] 3.10 Render dashed perpendicular time-grid lines for years, months, weeks, and days according to zoom level.
  - [x] 3.11 Use stronger major lines and lighter minor lines, with sparse labels and no overlap at high zoom.
  - [x] 3.12 Extend grid lines above and below the track area and center the comparison lanes within the timeline.
  - [x] 3.13 Draw a short, track-colored leader line from each event point or range to its nearby event label.
  - [x] 3.14 Keep timeline controls symmetrically ordered as earlier, zoom out, reset, zoom in, later.
  - [x] 3.15 Make the timeline legend neutral gray and independent of track colors.
  - [x] 3.16 Prevent track and event text selection and remove mouse-hover text highlighting in SVG.
  - [x] 3.17 Add tests for grid density, leader lines, timeline height, control order, and legend appearance.
  - [x] 3.18 Add a dedicated track-name column to the chronological summary and keep the date, track and event columns aligned on desktop and mobile.
  - [x] 3.19 Add track visibility checkboxes in the track editor and let users select two or more tracks to merge into one timeline track.
  - [x] 3.20 Prevent timeline label collisions by allocating more lane height, distributing labels across vertical rows, clamping labels inside the plot, truncating excessively long titles, and drawing readable text halos.
  - [x] 3.21 Add fine zoom steps and daily tick resolution for dense periods, allowing close-up views of individual months and days instead of stopping at broad year ranges.
  - [x] 3.22 Add a leading-track control that constrains the shared scale to the selected track's first and last event, and clamp panning within the zoomed scale.
  - [x] 3.23 Collapse each track's event list by default in the editor while keeping a per-track event count and manual expansion control.
  - [x] 3.24 Add a shared, clearable selection guide at the selected event's start, synchronized with zoom and pan.
  - [x] 3.25 Distinguish track lanes with subtle color and match those colors in the chronological summary alongside track names.
  - [x] 3.26 Place selected-event details before the chronological summary, including its track, with Polish and English controls.
  - [x] 3.27 Render the selected-event guide as a solid red line under event labels and emphasize events within 48 pixels in either direction.
  - [x] 3.28 Restore track-end arrows, remove the fixed lane-origin vertical lines, and reduce the mobile track-name column while shortening long names.
  - [x] 3.29 Use the `We vs History` wordmark in the header, show the full emblem beside the desktop start heading, hide it on mobile, and use a transparent circular profile-versus-Spartan favicon.
  - [x] 3.30 Render optional local/remote photograph indicators and primary thumbnails on SVG events; show `+N` for multiple photographs.
  - [x] 3.31 Provide hide/icon/thumbnail photo display settings and automatically use icons at highly zoomed-out scales.
  - [x] 3.32 Implement the Coincidence Window UI for exact dates, overlapping periods and configurable 1/5/10-year proximity.

- [ ] 4.0 Add local persistence and data import/export
  - [x] 4.1 Configure IndexedDB through `idb` for comparison projects, tracks, and events; define the database version and migrations.
  - [x] 4.2 Implement an independent `storage` layer with read, create, update, and delete operations.
  - [x] 4.3 Load projects on startup and show loading, empty-project, and read-error states.
  - [x] 4.4 Store local image Blobs in a dedicated IndexedDB `media` object store and verify repository read/write behavior.
  - [x] 4.5 Handle unavailable IndexedDB, transaction errors, and storage limits with an explicit message and no silent data loss.
  - [x] 4.6 Export versioned JSON through a Blob and local download; do not send data to a server.
  - [x] 4.7 Export CSV through Papa Parse with headers and correct handling of Polish characters, separators, quotes, and newlines.
  - [x] 4.8 Import JSON and CSV, validate their format and structure, and show a clear error report.
  - [x] 4.9 Let users import as a new project or explicitly add tracks to an existing project; preview conflicts and never overwrite silently. Failed or cancelled imports must leave existing projects unchanged.
  - [x] 4.10 Test full CSV/JSON project round trips, including tracks, Polish characters, empty fields, date ranges, and partial dates.
  - [x] 4.11 Add tests for project-store transactions, schema migrations, and behavior on write failures.
  - [x] 4.12 Add a `.wvh` ZIP-compatible project backup containing `project.json`, local media binaries and remote media metadata; validate paths and limits before import.
  - [x] 4.13 Simplify CSV to the fields required for project, track, event, appearance, date, category, and source data.
  - [x] 4.14 Remove unused project and track description fields, subject type, project ID, and CSV schema-version columns.
  - [x] 4.15 Ignore unknown JSON fields and extra CSV columns during import.
  - [x] 4.16 Preserve `createdAt` and refresh `updatedAt` whenever JSON or CSV is exported.
  - [x] 4.17 Reset imported projects to editable mode instead of retaining read-only showcase state.
  - [x] 4.18 Show event details, source citations, descriptions, categories, and source links after point/range selection.
  - [x] 4.19 Separate SVG panning pointer handling from event selection so points and labels open details reliably.
  - [x] 4.20 Add tests for simplified CSV headers, extra-field tolerance, import editability, and source links.

- [ ] 5.0 (Phase 2) Add GEDCOM as a family-history track source
  - [ ] 5.1 Add local `.ged` file selection and handle read errors without uploading the file to a server.
  - [ ] 5.2 Prototype `@treeviz/gedcom-parser` and `read-gedcom` with representative files; compare license, supported versions, relationship helpers, browser bundle, character encoding, and malformed-file handling. Prefer TreeViz for its relationship features; retain `read-gedcom` as a fallback if browser bundling or decoding fails.
  - [ ] 5.3 Parse individuals and family relationships; extract the NAME, BIRT, MARR, DEAT, and DATE tags.
  - [ ] 5.4 Map GEDCOM dates, including supported partial dates, to the internal model without inventing unknown precision.
  - [ ] 5.5 Display the people found in the file and allow the user to select a focal person (probant).
  - [ ] 5.6 Add relationship-scope filters for ancestors, descendants, immediate family, or everyone, according to the agreed product scope.
  - [ ] 5.7 Convert selected people and genealogical events into a new project track while preserving source and date precision.
  - [ ] 5.8 Warn when the selected GEDCOM contains more than 50 people or the import would create more than 50 events; show both counts and let users continue or cancel.
  - [ ] 5.9 Add GEDCOM test fixtures and parser tests for valid data, missing dates, malformed records, and different relationship scopes.
  - [ ] 5.10 Test character decoding for representative UTF-8, UTF-16, CP1252, and ANSEL GEDCOM files; report unsupported encodings instead of silently corrupting names.

- [ ] 6.0 (Phase 1) Add reviewed showcase collections
  - [x] 6.1 Select clearly scoped showcase topics: discoveries, music and art, modern Polish history, and world wars; do not promise full coverage of every topic.
  - [x] 6.2 Define track/event records with point dates or date ranges, endpoint precision, source citations, license, and review date.
  - [x] 6.3 Bundle the reviewed example as static JSON; let users create other subjects and import their own data with CSV/JSON.
  - [x] 6.4 Display tracks on the same shared time scale and show event details and source citations.
  - [x] 6.5 Add tests for source display, date ranges, track comparisons, and partial-date precision.
  - [x] 6.6 Add curated collections for discoveries, music and art, modern Polish history, and world wars with scoped static JSON, source links, review dates, and licenses.
  - [x] 6.7 Keep current-events coverage (for example, Ukraine or Myanmar) out of Phase 1; any later snapshot must show sources, uncertainty, and last-reviewed date.
  - [x] 6.8 If AI assists editorial drafting, require source references and human review; never use AI as the factual source or send user-created projects to it.
  - [x] 6.9 Build a start screen with four showcased comparison cards for discoveries, music and art, modern Polish history, and world wars; show each topic, period, track count, and last-reviewed date and let users open a collection read-only or make a separate local editable copy. Keep create/import actions available inside project tools.
  - [x] 6.10 Let users preview and download a correction-proposal JSON containing only the selected public event's proposed changes, dataset/version and event IDs, reason, and source references; test that it excludes the user's project and is not transmitted automatically.
  - [x] 6.11 Document the manual maintainer review process; publish accepted corrections by updating the versioned static collection and its review date, then releasing the updated app.
  - [x] 6.12 Replace the world-buildings showcase card with a scoped modern Polish-history showcase imported from the reviewed CSV dataset.
  - [x] 6.13 Allow a custom comparison to append tracks from any ready-made showcase without changing the published collection.
  - [x] 6.14 Replace the inventions, music/art and world-war datasets with the supplied reviewed CSV collections and add Humanity's Greatest Discoveries as the replacement for inventions.
  - [x] 6.15 Add Polish and English names for ready-made projects and track titles; select the localized name from the current UI language.
  - [x] 6.16 Enrich ready-made tracks with reviewed Wikimedia Commons remote photographs and attribution metadata.

- [ ] 7.0 Add visualization export and print support
  - [x] 7.1 Export the visible timeline to PNG at screen resolution (72 DPI).
  - [x] 7.2 Export a print PNG at 300 DPI using documented physical dimensions (A4 landscape is the initial candidate); verify that text and timeline elements remain legible.
  - [x] 7.3 Export the comparison to PDF using jsPDF and verify output for different numbers of tracks, events, and date ranges.
  - [x] 7.4 Ensure exports include all selected tracks, shared scale, date ranges, descriptions, source notes, and legend.
  - [x] 7.5 Handle file generation and download errors with a clear message to the user.
  - [x] 7.6 (P2) Allow the timeline to be downloaded as SVG; use the same SVG representation as the source for PNG export.
  - [ ] 7.7 (P2) Research print partners and document a safe file-transfer or ordering flow; do not share data without an explicit user action.
  - [ ] 7.8 Add export tests and manually verify sample PNG/PDF files.

- [ ] 8.0 Verify quality, privacy, and MVP readiness
  - [x] 8.1 Run Vitest for all MVP modules and components; fix issues that block user flows.
  - [ ] 8.2 Manually verify creating/editing projects, tracks, and events, refreshing the app, and retaining data.
  - [ ] 8.3 Manually verify CSV/JSON project import/export, including Polish characters, tracks, date ranges, and clear errors for invalid files.
  - [ ] 8.4 Manually verify a multi-track comparison and PNG/PDF export at supported screen sizes.
  - [x] 8.5 Inspect network traffic to confirm that user projects and imported files are not sent to a server and correction proposals are not transmitted automatically.
  - [ ] 8.6 Check form accessibility, validation messages, keyboard controls, and visual contrast.
  - [ ] 8.7 Test whether a first-time user can create a two-track comparison and export it in under 10 minutes without help.
  - [x] 8.8 Build the production version with Vite and verify that static files work without a backend.
  - [ ] 8.9 Verify provider terms, project visibility, and organizational policies, then configure the static application on Cloudflare Pages (recommended candidate) from a Git repository and verify the deployed build.
  - [x] 8.10 Update the README with the approved stack, Node/npm requirements, installation, development, tests, build, and limitations.
  - [x] 8.11 Verify Phase 1 criteria: the start screen presents the featured example and create/import actions; users can compare tracks, inspect sources, keep projects local, import/export CSV/JSON, and export PNG/PDF. GEDCOM is not a Phase 1 gate.
  - [x] 8.12 Test that opening or copying an example does not alter the published collection, and that users understand a correction proposal is only exported—not automatically sent or published.
  - [x] 8.13 Add a Polish/English language switch in the top-right corner and keep interface strings plus ready-made project/track names available in both languages. Polish is the default.
  - [x] 8.14 Do not present user projects as account-backed or maintain a project-list screen; data remains browser-local and is restored only for the active browser profile.

- [x] 9.0 Implement V2 media and coincidence features
  - [x] 9.1 Add the `MediaAsset` model for local and remote photographs.
  - [x] 9.2 Store local JPG/PNG binaries in the dedicated IndexedDB `media` object store with 5 MB validation.
  - [x] 9.3 Add media repository, reference cleanup and shared/local/remote metadata support.
  - [x] 9.4 Add event-editor media controls and a selected-event photograph gallery/lightbox.
  - [x] 9.5 Add SVG photo indicators, thumbnails, `+N` badges and hide/icon/thumbnail display settings.
  - [x] 9.6 Implement the pure coincidence engine with exact, period and proximity matching.
  - [x] 9.7 Add the Coincidence Window panel, track grouping, filters and timeline selection interaction.
  - [x] 9.8 Add direct Wikimedia Commons API search and attach selected results as remote media assets.
  - [x] 9.9 Preserve existing CSV v1, add JSON media format v2 and add `.wvh` full-project backups.
  - [x] 9.10 Enrich ready-made showcases with Wikimedia Commons photographs and bilingual project/track names.

  - [ ] 10.0 (Public product introduction) Add landing and legal pages
    - [x] 10.1 Replace the default public entry with a polished Polish/English product introduction.
    - [x] 10.2 Preserve the existing application at `#/app` and route through hash links compatible with GitHub Pages.
    - [x] 10.3 Present verified value propositions: shared scale, parallel tracks, periods, sources, media, Coincidence Window and local backups.
    - [x] 10.4 Use the real timeline component for the hero preview.
    - [x] 10.5 Add responsive Privacy, Terms and License/Copyright pages.
    - [x] 10.6 State actual IndexedDB, localStorage, Wikimedia, hosting and server-log boundaries.
    - [ ] 10.7 Owner to provide official legal name, copyright holder, year and contact address.
    - [ ] 10.8 Owner to select an open-source, proprietary or other project license.
