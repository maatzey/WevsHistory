📋 Product Requirements Document (PRD)

\#\# \*\*WevsHistory — Comparative History Visualizer\*\*

\*\*Version:\*\* 2.3
\*\*Date:\*\* December 7, 2026
\*\*Status:\*\* In the planning phase
\*\*Location:\*\* \`History/WevsHistory (PRD).md\`

> **Approved product direction (December 7, 2026):** Phase 1 focuses on comparing multiple histories as parallel tracks on one shared timeline. Users can create or import histories about countries, cities, companies, communities, or themes. GEDCOM is deferred to Phase 2, when family history can become another track. This is the current approved product scope.

\---

\#\# 1\. \*\*Introduction / Overview\*\*

\#\#\# 1.1 Product Description
WevsHistory is a browser-based tool for comparing multiple histories on parallel tracks that share one time scale. Users can compare countries, cities, companies, communities, or historical themes, and see what happened at the same time. The app is a visualization and authoring tool, not a complete encyclopedia of historical content. Phase 1 operates without accounts or a user-data server; GEDCOM genealogy import is planned for Phase 2.

\#\#\# 1.2 The problem we are solving
\|Problem\|Solution \|  
\|---------\|-------------\|  
\|It is difficult to compare histories visually\|Place multiple subjects on parallel tracks with one shared time scale\|  
\|Generic timeline tools need users to prepare data\|Provide a simple editor, CSV/JSON import, and one reviewed example collection\|  
\|Historical claims can be hard to verify\|Show source citations, date precision, and review dates for curated content\|  
\|Users may not want to upload their research\|Keep user-created projects in the browser and do not require accounts or cloud storage\|  
\|Genealogy data is a useful additional source\|Add GEDCOM as a Phase 2 input, not a Phase 1 dependency\|

\#\#\# 1.3 Key Assumptions
\- ✅ \*\*Local-first projects\*\* – user-created comparison projects stay in the browser
\- ✅ \*\*File-based portability\*\* – users can import and export CSV/JSON
\- ✅ \*\*Parallel comparison\*\* – every track shares the same time scale
\- ✅ \*\*Sourced content\*\* – curated examples identify sources and date uncertainty
\- ✅ \*\*Two-stage scope\*\* – comparative history in Phase 1; GEDCOM in Phase 2

\---

\#\# 2\. \*\*Project Goals\*\*

\#\#\# 2.1 Business Objectives
\|Purpose\|Metric\|Target\|  
\|-----\|---------\|--------\|  
\|User value\|First-time users who complete and understand a comparison\|Validate through moderated usability tests before setting a growth target\|  
\|Usability \|Users who can create and export a two-track comparison without help\|At least 4 of 5 participants in an initial usability round\|  
\|Efficiency\|Time to first useful comparison\|Aim for under 10 minutes; validate with users\|  
\|Trust\|Curated events with traceable sources and visible date precision\|All published showcase entries\|

\#\#\# 2.2 Product Goals
1\. Make it easy to compare at least two histories on a shared time scale
2\. Support both dated events and longer historical periods
3\. Make sources and uncertainty visible for curated history
4\. Keep user projects portable and local-first
5\. Add GEDCOM as a separate Phase 2 data source

\---

\#\# 3\. \*\*Target Groups and User Stories\*\*

\#\#\# 3.1 User Personas

\|Persona\|Description \|Main need\|  
\|---------\|------\|-----------------\|  
\|\*\*Marta (28 years old)\*\* \|History teacher\|A clear visual comparison for a lesson or presentation\|  
\|\*\*Alex (32 years old)\*\* \|History communicator or student\|Compare countries, movements, or conflicts over the same period\|  
\|\*\*Piotr (50 years old)\*\* \|Company or city-history editor\|Place an organization or place on a timeline beside broader events\|  
\|\*\*Tomek (45 years old; Phase 2)\*\* \|Amateur genealogist\|Add a selected family history from GEDCOM as another comparison track\|

\#\#\# 3.2 User Stories

\#\#\#\# US-001: Comparing Histories
\> \*\*As\*\* a history teacher or communicator
\> \*\*I want\*\* to create multiple tracks on one shared time scale
\> \*\*To\*\* show what happened at the same time across different subjects

\*\*Acceptance criteria:\*\*
\- \[ \] I can create and label at least two tracks in a project
\- \[ \] I can add point events and periods with start/end dates
\- \[ \] Events on different tracks align to the same time scale
\- \[ \] I can inspect event details, date precision, and available sources
\- \[ \] I can edit or delete tracks and events

\#\#\#\# US-002: Data Export and Import
\> \*\*As\*\* user
\> \*\*I want\*\* to save my data to a file and load it later
\> \*\*So that\*\* you don't lose your work between sessions

\*\*Acceptance criteria:\*\*
\- \[ \] I can export the data to CSV format
\- \[ \] I can export the data to JSON format
\- \[ \] I can import a previously saved file
\- \[ \] The system validates the imported file

\#\#\#\# US-003: GEDCOM Import (Phase 2)
\> \*\*As\*\* an amateur genealogist
\> \*\*I want\*\* to import a GEDCOM file from my genealogy program
\> \*\*To\*\* quickly create a timeline of my family

\*\*Acceptance criteria:\*\*
\- \[ \] I can load the .ged file
\- \[ \] The system automatically extracts dates of births, weddings and deaths
\- \[ \] I can select the "Main Person" (the proband) from the list
\- \[ \] I can determine the scope of kinship (ancestors, descendants, everyone)
- \[ \] The system warns if the file contains more than 50 people or the selected import would create more than 50 events; the user can continue or cancel

\#\#\#\# US-004: Exploring a Sourced Example Collection
\> \*\*As\*\* a user
\> \*\*I want\*\* to open a ready-made, carefully scoped comparison
\> \*\*To\*\* understand the product and explore a historical topic without researching every event first

\*\*Acceptance criteria:\*\*
\- \[ \] The example contains multiple labeled tracks on one time scale
\- \[ \] Curated events include sources and date precision
\- \[ \] The app clearly states that the example is scoped and not a complete history
\- \[ \] The start screen lets me open the featured example, create a project, or import a project
\- \[ \] I can make a separate local copy of the example without changing its published version
\- \[ \] I can preview and manually export a correction proposal; it is not sent to the administrator or published until I choose to send it separately

\#\#\#\# US-005: Export for printing
\> \*\*As\*\* user
\> \*\*I want\*\* to print my timeline in high quality
\> \*\*To\*\* create a physical keepsake

\*\*Acceptance criteria:\*\*
\- \[ \] I can export the timeline as a print-suitable PDF and as a PNG for screen or print
\- \[ \] I can export a PNG; JPG support is optional and should be validated separately
\- \[ \] I can save a print-ready file; integration with a print partner is a later option

\---

\#\# 4\. \*\*Functional Requirements\*\*

\#\#\# 4.1 Data Entry Module

\|ID\|Requirement\|Priority \|  
\|----\|-----------\|-----------\|  
\|FR-001\|The system must let users add a dated event to a selected track with a title, description, optional category, and source citation\|P0 (Critical) \|  
\|FR-002\|The system must validate event start and optional end dates\|P0\|  
\|FR-003\|The system must support partial/approximate dates and preserve precision for both endpoints\|P0\|  
\|FR-004\|The system must allow you to assign a category to an event \|P1\|  
\|FR-005\|Optional event images may be considered after the comparison MVP; validate type and size if implemented\|P2\|  
\|FR-006\|The system must store projects, tracks, and events locally in IndexedDB\|P0\|

\#\#\# 4.2 Import/Export Module

\|ID\|Requirement\|Priority \|  
\|----\|-----------\|-----------\|  
\|FR-010\|The system must export comparison projects, tracks, and events to CSV\|P0\|  
\|FR-011\|The system must export comparison projects, tracks, and events to JSON\|P0\|  
\|FR-012\|The system must import valid CSV project/track/event data\|P0\|
\|FR-013\|The system must import valid JSON project/track/event data\|P0\|
\|FR-014\|The system must validate imported files and display clear errors \|P0\|  
\|FR-015\|A future version may offer a ZIP project package; include media only if media support is added and user need is validated\|Later\|

\#\#\# 4.3 GEDCOM Import Module (Phase 2 only)

\|ID\|Requirement\|Priority \|  
\|----\|-----------\|-----------\|  
\|FR-020\|Phase 2: parse GEDCOM (.ged) files locally in the browser\|P2\|  
\|FR-021\|Phase 2: extract supported person, family, and event records\|P2\|  
\|FR-022\|Phase 2: let the user select a focal person and relationship scope\|P2\|
\|FR-023\|Phase 2: convert reviewed GEDCOM content into a new comparison track\|P2\|  
\|FR-024\|Phase 2: warn when a file contains more than 50 people or the selected import would create more than 50 events\|P2\|  
\|FR-025\|Phase 2: preserve partial and approximate GEDCOM date precision\|P2\|

\*\*GEDCOM Flow Chart:\*\*
\`\`\`  
┌─────────────────────────────────────────────────────────────────────┐  
│ GEDCOM IMPORT \- FLOW │
├─────────────────────────────────────────────────────────────────────┤  
│                                                                     │  
│ 1\. LOAD 2\. PARSE 3\. FILTER SELECTION │
│  ┌──────────┐          ┌──────────┐          ┌──────────────────┐   │  
│ │ File │ → │ Analysis │ → │ Main person: │ │
│ │ .ged │ │ marked  │ │ \[▼ Jan Kowalski\] │ │
│  └──────────┘          └──────────┘          │                  │   │  
│ │ Range: │ │
│ │ ○ Only ancestors│ │
│ │ ● Closest genus│ │
│ │ ○ Everyone │ │
│                                              └──────────────────┘   │  
│                                                       │             │  
│                                                       ▼             │  
│ 4\. MAPPING 5\. VISUALIZATION │
│  ┌──────────┐          ┌──────────────────────────────────────┐     │  
│ │ GEDCOM → │ → │ ──●────●────────●──────●────→ │ │
│ │ JSON │ │ 1950 1975 1989 2010 │ │
│  └──────────┘          └──────────────────────────────────────┘     │  
│                                                                     │  
└─────────────────────────────────────────────────────────────────────┘  
\`\`\`

\#\#\# 4.4 Visualization Module

\|ID\|Requirement\|Priority \|  
\|----\|-----------\|-----------\|  
\|FR-030\|The system must render multiple labeled history tracks against one shared horizontal time scale\|P0\|  
\|FR-031\|The system must support synchronized zooming and panning across all tracks\|P0\|  
\|FR-032\|The system must show event details, date precision, and source information when available\|P0\|  
\|FR-033\|The system must distinguish tracks using labels and visual styling, not color alone\|P0\|  
\|FR-034\|The system must display point events and longer date ranges\|P0\|
\|FR-035\|The comparison must be responsive on mobile, tablet, and desktop\|P1\|

\#\#\# 4.5 Curated Showcase Collection

\|ID\|Requirement\|Priority \|  
\|----\|-----------\|-----------\|  
\|FR-040\|Phase 1 must include one focused, source-cited example comparison bundled as static data\|P1\|  
\|FR-041\|The user must be able to create other tracks and histories without relying on the bundled example\|P0\|  
\|FR-042\|Curated records must preserve source, license, date precision, and review date\|P0\|  
\|FR-043\|The example must state its scope and must not imply complete coverage of a topic\|P0\|  
\|FR-044\|Current-events feeds are out of Phase 1; future snapshots require sources, review dates, and uncertainty labels\|Future\|
\|FR-045\|On launch, the start screen must show one featured comparison with its topic, period, scope, and last-reviewed date, plus actions to open it, create a project, or import a project\|P1\|
\|FR-046\|A curated example must open read-only; users may make a separate local copy that is not changed by future example updates\|P1\|
\|FR-047\|Prototype a correction proposal for a curated event as a separate JSON file; preview it and include only selected public-event changes, source references, reason, and dataset/event identifiers\|P1\|
\|FR-048\|A maintainer must review correction proposals and publish accepted changes only in a versioned static collection; the app must not submit or publish suggestions automatically\|P1\|
\#\#\# 4.6 Visualization Export Module

\|ID\|Requirement\|Priority \|  
\|----\|-----------\|-----------\|  
\|FR-050\|The system must export the timeline to PNG (72 DPI\- web)\|P0\|  
\|FR-051\|The system must export the timeline to PNG (300 DPI\- print)\|P1\|  
\|FR-052\|The system needs to export the timeline to PDF\|P1\|  
\|FR-053\|The system needs to export the timeline to SVG\|P2\|  
\|FR-054\|The system must enable redirection to the printing partner\|P2\|

\---

\#\# 5\. \*\*Non-Goals\*\*

The following features are \*\*NOT\*\* part of the current project scope:

\|ID\|Element outside the scope\|Reason \|
\|----\|----------------------\|-------\|  
\|NG-001\|User registration and login\|Not needed for local-first project creation\|  
\|NG-002\|Cloud project storage\|Keep user-created projects in the browser; verify no-upload behavior before release\|  
\|NG-003\|Online project sharing\|Not part of Phase 1; it requires separate privacy and infrastructure decisions\|
\|NG-004\|Real-time collaborative editing\|Out of scope MVP\|  
\|NG-005\|Mobile app (native)\|Focus on web app (PWA in the future)\|  
\|NG-006\|Runtime AI and automatically generated historical narratives\|Not needed for Phase 1; editorial drafts require source checks and human review\|
\|NG-007\|GEDCOM import\|Deferred to Phase 2; not a Phase 1 dependency or release gate\|
\|NG-008\|Complete prebuilt history of every country, company, city, or topic\|The app is a comparison tool; Phase 1 includes one scoped example and user-created/imported tracks\|
\|NG-009\|Live current-events feed\|Deferred until a reliable, sourced human-review and update process exists\|

\---

\#\# 6\. \*\*Technical Architecture\*\*

\#\#\# 6.1 Technology Stack

\|Layer \|Proposed technology \|Reason / qualification \|  
\|---------\|-----------------------\|----------------------\|  
\|\*\*Frontend\*\* \|React + TypeScript + Vite\|Maintainable browser app with static builds; proposed, pending approval\|  
\|\*\*Visualization\*\* \|SVG\|Selectable timeline elements and a reusable source for image export\|
\|\*\*GEDCOM Parsing (Phase 2)\*\* \|\`@treeviz/gedcom-parser\` prototype; \`read-gedcom\` fallback\|Do not add to Phase 1; test browser bundling, relationships, and encodings before Phase 2\|  
\|\*\*Local storage\*\* \|IndexedDB via \`idb\`\|Suitable for structured records and attached media in the user's browser\|  
\|\*\*CSV import/export\*\* \|Papa Parse\|Use a maintained CSV parser rather than ad-hoc string splitting\|  
\|\*\*PDF export\*\* \|jsPDF; derive PNG from SVG\|Client-side export; validate output size and legibility\|  
\|\*\*Testing\*\* \|Vitest + React Testing Library\|Test application rules and user-visible behavior\|  
\|\*\*Hosting\*\* \|Static hosting; provider to be selected\|No user-data server is required\|  
\|\*\*Showcase data\*\* \|One focused, reviewed static JSON collection\|Choose one scope after user testing; record sources, licenses, date precision, and review date\|

\> **Phase 1 technical baseline:** use the proposed stack above for a static, local-first comparison tool. Model each project as tracks containing point events or date ranges. Support user-created/imported histories and ship one carefully scoped, source-cited example. Do not add GEDCOM, a live news feed, accounts, cloud sync, runtime AI, or a user-data backend to Phase 1. See the system architecture document for trade-offs and validation steps.

\#\#\# 6.2 Security Architecture

\`\`\`  
┌─────────────────────────────────────────────────────────────────────┐  
│ PRIVACY ARCHITECTURE │
├─────────────────────────────────────────────────────────────────────┤  
│                                                                     │  
│ USER BROWSER (personal-data processing) │
│   ┌─────────────────────────────────────────────────────────────┐   │  
│   │                                                             │   │  
│   │  ┌───────────┐   ┌───────────┐   ┌───────────┐              │   │  
│ │ │ Enter │ → │ Process │ → │ Visualize │ │ │
│ │ │ data │ │ local │ │ │ │ │
│   │  └───────────┘   └───────────┘   └───────────┘              │   │  
│   │        │                               │                    │   │  
│   │        ▼                               ▼                    │   │  
│   │  ┌───────────┐                   ┌───────────┐              │   │  
│ │ │ Import │ │ Export │ │ │
│ │ │ CSV/JSON/ │ │ PNG/PDF/ │ │ │
│ │ │ CSV/JSON │ │ CSV/JSON │ │ │
│   │  └───────────┘                   └───────────┘              │   │  
│   │                                                             │   │  
│ │ 📁 IndexedDB (projects and tracks) │ │
│   │                                                             │   │  
│   └─────────────────────────────────────────────────────────────┘   │  
│                                                                     │  
│ SERVER (minimum role) │
│   ┌─────────────────────────────────────────────────────────────┐   │  
│ │ • Serving static HTML/CSS/JS files │ │
│ │ • Reviewed example collection (static) │ │
│ │ • ❌ ZERO user data │ │
│   └─────────────────────────────────────────────────────────────┘   │  
│                                                                     │  
└─────────────────────────────────────────────────────────────────────┘  
\`\`\`

Phase 1 user projects use CSV/JSON files. A separate correction-proposal JSON may be exported manually; it is not a project import format and is never submitted automatically. GEDCOM is deliberately deferred to Phase 2 and is not shown as a Phase 1 capability.

\---

\#\# 7\. \*\*Development Roadmap\*\*

\#\#\# Phase 1: Comparative History MVP

\|Order \|Task \|Deliverable\|  
\|---------\|---------\|-------------\|  
\| 1 \|Test the comparison concept with teachers, history communicators, and people documenting a place or organization\|Validated prototype and first-use flow\|  
\| 2 \|Define projects, tracks, point events, date ranges, source citations, and date precision\|Versioned comparison data model\|  
\| 3 \|Build the shared-scale, multi-track SVG visualization\|Interactive comparison with synchronized zoom and pan\|  
\| 4 \|Add local persistence and CSV/JSON project import/export\|Portable, browser-based projects\|  
\| 5 \|Prepare one focused, source-cited showcase collection\|A usable example, not a complete history encyclopedia\|  
\| 6 \|Add PNG/PDF export and run usability, accessibility, and privacy checks\|Phase 1 release candidate\|

\#\#\# Phase 2: GEDCOM as Another History Track

\|Order \|Task \|Deliverable\|  
\|---------\|---------\|-------------\|  
\| 1 \|Prototype the recommended GEDCOM parser against representative files\|Parser decision backed by browser, relationship, and encoding tests\|  
\| 2 \|Let the user select a focal person and relationship scope\|Reviewed family-history import flow\|  
\| 3 \|Convert selected family events into a separate comparison track\|Family history compared with other tracks\|  
\| 4 \|Verify import warnings, date uncertainty, privacy, and recovery behavior\|GEDCOM release candidate\|

\#\#\# Later, Only After the Core Comparison Is Validated

\|Potential extension\|Condition before implementation\|  
\|-------------------\|-----------------------------\|  
\|\*\*More curated collections\*\* \|Define scope, sources, licensing, review owner, and update process for each collection\|  
\|\*\*Current-events snapshots\*\* \|Provide sources, visible review dates, uncertainty labels, and a sustainable human editorial process; no unreviewed live feed\|  
\|\*\*PWA, extra languages, print integration, or sharing\*\* \|Validate user demand and assess privacy and operational needs\|

\---

\#\# 8\. \*\*AI and Editorial Content (Not a Product Dependency)\*\*

WevsHistory does not need runtime AI to compare histories. AI is not part of Phase 1 or the agreed GEDCOM Phase 2 scope. If an editor chooses to use AI to draft descriptions for a curated collection, the editor must supply sources and a human must verify every fact and description before publication. User-created project data must not be sent to an AI service by default.

\---

\#\# 9\. \*\*Success Metrics\*\*

\#\#\# 9.1 KPIs (Key Performance Indicators)

\|Metric\|Initial target\|Measurement method\|  
\|---------\|---------------\|----------------\|  
\|Comparison completion\|At least 4 of 5 participants can create and export a two-track comparison without help\|Moderated usability tests\|  
\|Time to first useful comparison\|Aim for under 10 minutes\|Observe first-time users; revise based on evidence\|  
\|Historical trust\|Every bundled example event has a traceable source and visible date precision\|Editorial checklist\|  
\|Data portability\|CSV/JSON project round-trip preserves tracks, events, and date ranges\|Automated tests and manual verification\|

\#\#\# 9.2 MVP Success Criteria

\- \[ \] User can create a multi-track comparison with at least two subjects
\- \[ \] Events and date ranges align correctly on the shared time scale
\- \[ \] User can inspect source and date precision for curated events
\- \[ \] User can import/export a project in CSV/JSON and export a PNG/PDF
\- \[ \] No user-created project data is uploaded in verified network tests
\- \[ \] A correction proposal is previewed before export and contains no unrelated project data
\- \[ \] GEDCOM is not required for Phase 1 acceptance

\---

\#\# 10\. \*\*Open Questions\*\*

\|ID\|Question \|Status \|Responsible \|  
\|----\|---------\|--------\|----------------\|  
\|OQ-001\|Which single showcase comparison should be used for the first release (for example, Poland/Iran in a defined period, a focused part of World War II in Europe, or a scoped process such as Christianization in Europe)?\|🟡 Validate with target users\|Product Owner / Content\|  
\|OQ-002\|Which sources, licenses, date conventions, and review checklist apply to the first showcase collection?\|🟡 Define before content publication\|Content Editor\|  
\|OQ-003\|What is the final project/track/event schema, including independent precision for start and end dates?\|🟡 Finalize before implementation\|Tech Lead\|  
\|OQ-004\|Can the proposed React + TypeScript + Vite stack and browser libraries be approved after license and compatibility checks?\|🟡 Pending validation\|Tech Lead\|  
\|OQ-005\|What is the intended process for future current-events snapshots (for example, Ukraine or Myanmar)? No live feed is planned until sources, review ownership, update cadence, and uncertainty labeling are defined.\|🔴 Deferred\|Product Owner / Content\|
\|OQ-006\|Which GEDCOM parser should Phase 2 use? Prototype \`@treeviz/gedcom-parser\` first and retain \`read-gedcom\` as a fallback if tests fail.\|🟡 Phase 2 evaluation\|Tech Lead\|
\|OQ-007\|What physical print dimensions should define print PNG resolution? A4 landscape is an initial candidate.\|🟡 Validate with sample output\|Product Owner / Design\|
\|OQ-008\|Which administrator contact channel should receive manually exported correction proposals, and how should submitters receive a review outcome?\|🟡 Define before inviting contributions\|Product Owner / Content\|

\---

\#\# 11\. \*\*Summary\*\*

\#\#\# Key Product Values

\|Value \|Implementation\|  
\|---------\|------------\|  
\|✅ \*\*Comparison\*\* \|Multiple histories align on one shared time scale\|  
\|✅ \*\*Clarity\*\* \|Events and longer periods are visually distinct; uncertain dates remain uncertain\|  
\|✅ \*\*Trust\*\* \|Curated examples include sources, licensing, and review dates\|  
\|✅ \*\*Portability\*\* \|Projects can be imported/exported as CSV/JSON and rendered as PNG/PDF\|  
\|✅ \*\*Privacy\*\* \|User-created projects stay in the browser; actual network behavior must be verified\|  
\|✅ \*\*Reviewed examples\*\* \|Public examples are static, versioned data; corrections are reviewed before publication\|  
\|✅ \*\*Extensibility\*\* \|GEDCOM is added as a new track source in Phase 2\|

\#\#\# Next Steps

1\. ✅ Confirm Phase 1 comparison-first direction and GEDCOM in Phase 2
2\. ⏳ Choose the first showcase topic and validate it with likely users
3\. ⏳ Finalize track/event date-range and citation model
4\. ⏳ Prototype the comparison interaction and validate the proposed stack
5\. ⏳ Start Phase 1 development; evaluate GEDCOM only when Phase 2 is planned

\---

\*\*Creation date:\*\* December 11, 2025
\*\*Last update:\*\* December 7, 2026, v2.3 — added the example start screen and reviewed correction workflow

\---  
