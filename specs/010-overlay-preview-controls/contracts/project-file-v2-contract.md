# Contract: Self-Contained Project File v2

**Feature**: `010-overlay-preview-controls`  
**Date**: 2026-12-30

## File

| Item | Value |
|------|--------|
| Extension | `.cmsproj` |
| Container | ZIP |
| Version | `2` |
| Manifest | `project.json` |
| PDF entries | `main.pdf`, `marker.pdf`, `booklet.pdf` if that document was loaded |

PDF entries MUST be the original file bytes (usable as PDFs after extract).

## `project.json` required fields

See [data-model.md](../data-model.md) ProjectFileV2.

Must include `settings.mainRotation` and `settings.markerRotation`.  
Must not include preview zoom or marker opacity.

## Save

| Host | Behavior |
|------|----------|
| Local file API available | User picks path; write ZIP bytes |
| GitHub Pages / static | Browser save or download of the same ZIP bytes |

Failed save: error message; workspace unchanged.

Local API write limit MUST allow typical multi-PDF projects (raise above 5 MB).

## Open

1. If bytes start with `{`, treat as legacy v1 JSON.
2. If bytes start with `PK`, treat as v2 ZIP.
3. v2: load embedded PDFs and settings; no PDF re-selection.
4. v1: restore settings; load PDFs from paths if the local API can read them; otherwise prompt to re-select by file name.
5. Corrupt / unknown file: error; workspace unchanged.

## Round trip

Save → New → Open restores:

- Embedded PDFs (v2)
- Offset, both document rotations, cuts, printer compensation
- Booklet gap and content height, active tab, project name

Does not restore zoom or marker opacity.

## Legacy compatibility

v1 files remain openable. Newly saved files MUST be v2.
