# Timetrack CSV folder

Put published timetrack CSV files directly in this folder.

- Files with names starting with `_` are templates and are ignored.
- One CSV file creates or replaces one timetrack.
- One row represents one event.
- Repeated project and track values are aggregated automatically.
- Repeated `projectId` values replace an existing showcase with the same ID.
- New `projectId` values add a new timetrack to the start screen and the track selector.

Use `_template.csv` as the starting point. Keep the CSV header unchanged when you create a real file.
