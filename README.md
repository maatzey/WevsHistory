# WevsHistory

WevsHistory is a client-side React application for comparing histories on a shared time scale.

## Phase 1 scope

- Create projects, tracks, and point or period events.
- Preserve independent year, year-month, and full-date precision.
- Keep projects in browser IndexedDB storage.
- Import and export versioned JSON and CSV files locally.
- Compare tracks in an accessible SVG timeline.
- Customize each track's color, font, and bold/italic text treatment.
- Export the timeline as SVG, PNG, print PNG, or PDF.
- Open or copy one of four reviewed showcase collections: discoveries, music and art, modern Polish history, or world wars.
- Create a local-only correction proposal for a public showcase event.

GEDCOM import is explicitly deferred to Phase 2.

## Requirements

- Node.js 20 or newer.
- npm.
- A modern browser with IndexedDB support: Chrome, Edge, Firefox, or Safari.

## Installation

```powershell
cd .\apps\wevshistory
npm.cmd install
```

## Development

From the repository root:

```powershell
npm.cmd run dev --prefix .\apps\wevshistory -- --host 127.0.0.1 --port 5173 --strictPort
```

Open `http://127.0.0.1:5173/`.

## Tests and build

```powershell
npm.cmd test --prefix .\apps\wevshistory
npm.cmd run build --prefix .\apps\wevshistory
npm.cmd run preview --prefix .\apps\wevshistory -- --host 127.0.0.1 --port 4173 --strictPort
```

## Stack

- React and TypeScript.
- Vite and strict TypeScript checking.
- SVG timeline rendering.
- IndexedDB through `idb`.
- Papa Parse for CSV.
- jsPDF for PDF export.
- Vitest and React Testing Library.

Licenses:

- `idb`: ISC.
- Papa Parse: MIT.
- jsPDF: MIT.

## Privacy and limitations

Projects, imported files, and correction proposals are processed in the browser. The app does not upload projects or files to a server. IndexedDB is local to the browser profile; clearing site data or using another browser/profile can remove projects. Export backups are important.

The Phase 1 showcase is deliberately small and source-cited. It is not a complete historical encyclopedia. Correction proposals are downloaded locally and are not published or transmitted automatically.
