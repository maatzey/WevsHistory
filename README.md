# WevsHistory

**See what happened at the same time—in different places.**

WevsHistory is a browser-based tool in development for comparing histories on parallel timelines. Put countries, cities, companies, communities, or themes on a shared time scale to see what happened at the same time. The app is a visualization tool, not an attempt to provide a complete encyclopedia of history.

> **Project status:** Phase 1 implementation has started. The React + TypeScript + Vite shell is in `apps/wevshistory/`; storage, event authoring, import/export, and the reviewed showcase are still to come.

## Planned features

- Open a featured, reviewed comparison on the start screen; create a project, import one, or make a separate local copy of the example.
- Build a comparison project with separate timeline tracks for different subjects.
- Add dated events and longer historical periods, with sources and visible date uncertainty.
- Compare tracks on one shared, interactive time scale with zooming, panning, and event details.
- Import and export project data in CSV and JSON formats.
- Start from a small, reviewed example collection; add other histories with user-created data.
- Export the comparison to PNG and PDF; consider SVG as a later enhancement.
- Add GEDCOM import in Phase 2, so family history can become another track.

Detailed requirements and the development roadmap are in the [PRD](WevsHistory%20%28PRD%29%20%281%29.md).

## Privacy

The project is intended to process user data in the browser, without accounts or server-side storage of that data. Data is intended to remain in the browser and move between sessions through file export and import. Public example collections are served as static files. A user may preview and export a separate correction proposal; the app will not send it automatically or include the user's full project. Only if the user later chooses to send that file does the selected proposal leave the browser.

This describes the intended design; it does not mean that a finished application currently provides these guarantees.

## Intended audience

- Teachers, students, and history communicators preparing visual comparisons.
- People documenting the history of a city, company, community, or subject.
- Genealogists and families in Phase 2, after GEDCOM import is added.

## Roadmap

1. **Phase 1 — comparison MVP:** create parallel tracks, add point events and date ranges, compare them on a shared scale, import/export CSV and JSON, and publish one carefully sourced example collection.
2. **Phase 2 — genealogy input:** add GEDCOM import and let users compare a selected family history with other tracks.

Additional curated collections and current-events snapshots are future possibilities, not a third committed phase. They require clear sources, review dates, and a sustainable editorial process; there is no live news feed in Phase 1.

Feature scope and sequencing are described in the [PRD](WevsHistory%20%28PRD%29%20%281%29.md). The implementation uses React + TypeScript + Vite, an SVG-rendered comparison, IndexedDB for local projects, CSV/JSON files, and static hosting. The [architecture document](docs/architecture.md) records the data model, recommendations, alternatives, and items that still need confirmation.

## Recommended approach

- Keep user-created projects in the browser; do not add accounts, cloud sync, or a user-data backend to Phase 1.
- Model each project as multiple tracks on one shared time axis; support both point events and longer date ranges.
- Let users create their own histories and import/export them with CSV/JSON.
- Ship one reviewed, source-cited example collection instead of trying to cover every country, period, and topic.
- Keep current events out of the first release until there is a reliable human review and update process.
- Defer GEDCOM and its parser to Phase 2.
- Use a no-cost static-hosting plan if its current limits and policies fit; Cloudflare Pages is the recommended candidate. A custom domain is optional and can wait.

## Getting started

The application currently contains a starter workspace and in-memory track editor. Project data is not persisted yet.

```powershell
cd .\apps\wevshistory
npm install
npm run dev
```

Run `npm test` for component tests and `npm run build` to create the static production build.

## Documentation

- [System architecture](docs/architecture.md) — proposed technical design, data flows, privacy boundaries, and functional areas.
- [WevsHistory — PRD](WevsHistory%20%28PRD%29%20%281%29.md) — product requirements, technical assumptions, scope, and roadmap.
- [Implementation tasks](tasks/tasks-wevshistory.md) — Phase 1 work items and Phase 2 GEDCOM tasks.
- [Task-list generation guide](generate-tasks%20%282%29.md) — the process for creating task lists from requirements.
