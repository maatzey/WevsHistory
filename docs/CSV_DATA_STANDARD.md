# WevsHistory – CSV Data Standard

Status: proposed v1.0; validate against the current repository and build
script before treating as normative.

## Schema

Use the latest repository template and scripts/build-showcases.cjs as
the authoritative contract. Do not silently add or remove columns. The
proposed schema is:

``` csv
projectId,showcaseId,projectTitle,projectTitlePl,projectTitleEn,topic,topicPl,topicEn,period,periodPl,periodEn,scope,scopePl,scopeEn,trackId,trackTitle,trackTitlePl,trackTitleEn,eventId,eventTitle,eventTitlePl,eventTitleEn,eventStartDate,eventStartDatePrecision,eventEndDate,eventEndDatePrecision,eventDescription,eventDescriptionPl,eventDescriptionEn,eventCategory,eventCategoryPl,eventCategoryEn,mediaIds,mediaId,mediaUrl,mediaCaption,mediaAuthor,mediaCredit,mediaLicense,mediaSourcePage,mediaIsPrimary
```

The example is not a guarantee of current build compatibility. An
exported index is not part of this proposed schema.

## Conceptual model

- Showcase: topic of exploration.
- Track: distinct perspective or narrative (region, actor, civilization,
  field or process).
- Category: thematic filter (politics, war, science, etc.).
- Event: point or duration.
- Media: relevant, licensed visual context.

Use few meaningful tracks and reusable categories. Avoid unnecessary
duplication of events between tracks.

## Identifiers and metadata

Use stable lowercase kebab-case identifiers without diacritics. Preserve
IDs in existing datasets. Event IDs must be unique within a showcase.
Reuse identical titles for the same track and category. Keep
project/showcase metadata consistent. Base display fields should match
the English localized fields under the proposed convention; confirm with
the importer.

## Dates

| Precision | Example    | Meaning         |
|-----------|------------|-----------------|
| year      | 1945       | Known year only |
| month     | 1945-08    | Known month     |
| day       | 1945-08-06 | Known day       |

Proposed BCE notation: negative integer years, e.g. `-44`, precision
`year`. Confirm parser support and year-zero convention before relying
on BCE conversions. Do not invent month or day. Explain approximate or
disputed dates in descriptions. For periods use eventEndDate and
eventEndDatePrecision independently. For point events leave the end date
empty. End must not precede start. For ongoing processes leave unknown
end empty if supported; otherwise document importer behavior.

## Localization

Provide equivalent Polish and English content in localized title,
description and metadata columns. Translate naturally, preserving
factual meaning. IDs remain unchanged. Proposed default language:
English. Confirm actual fallback behavior.

## Editorial content

Use concise descriptive titles and 2–4 factual sentences where
appropriate. Explain significance, context and uncertainty. Cover major
milestones and meaningful less-known events. Avoid filler, duplication
and invented precision.

## Media

Populate mediaIds, mediaId, mediaUrl, mediaCaption, mediaAuthor,
mediaCredit, mediaLicense, mediaSourcePage and mediaIsPrimary where
applicable. Verify the actual asset and license; prefer public domain,
CC0 and appropriate Creative Commons materials. Use the actual asset URL
and a separate source page. Record attribution as required. Do not
invent metadata. Leave unverified assets out. Avoid repetitive imagery.
Multiple-media row semantics, ID separators and boolean representation
must follow the actual importer; do not infer them from this document.

## Sources

Verify historical facts using authoritative sources. Media source pages
are not automatically historical citations. If no historical-source
column is supported, include sources in a separate research report
rather than changing the CSV schema.

## Serialization

UTF-8; comma delimiter; RFC 4180-compatible quoting; one header row; no
accidental index; no literal NaN/None/null/undefined for empty values.
Keep dates as strings. Confirm line endings and boolean serialization
against the importer.

## Validation checklist

- Exact current schema and required fields.
- Unique IDs, stable existing records, consistent metadata.
- Valid dates and precision; valid ranges.
- Meaningful tracks and reusable categories.
- Complete and equivalent PL/EN text.
- No semantic duplicates or major chronological gaps.
- Verified facts and media licenses.
- Round-trip CSV parsing and actual build validation.
- Report unresolved issues and coverage.

## Change control

Update this document and the build validator together whenever the
schema changes. Version changes and record compatibility decisions. Do
not assume a proposed rule has been implemented until tested.
