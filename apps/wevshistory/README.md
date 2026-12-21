# WevsHistory application

```powershell
cd .\apps\wevshistory
npm.cmd install
npm.cmd run dev
npm.cmd test
npm.cmd run build
```

The app keeps project data in browser IndexedDB. JSON and CSV import/export, PNG, print PNG, SVG, and PDF downloads are processed locally.

The start screen offers four reviewed showcase collections:

- Odkrycia
- Muzyka i sztuka
- Nowoczesna historia Polski
- Wojny światowe

Each collection is bundled as static, source-cited JSON and opens either read-only or as a separate editable local copy.

Additional or updated collections can be maintained as CSV files in `showcases/csv/`. See [the CSV showcase guide](../../docs/showcase-csv.md).

## Public site and legal pages

The default public route is a Polish/English product introduction. The application workspace is available at `#/app`; legal pages are available at `#/privacy`, `#/terms`, and `#/license`.

These hash routes are intentionally used for GitHub Pages compatibility without server-side rewrites.
