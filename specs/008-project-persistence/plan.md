# Implementation Plan: Project Create / Save / Load

**Spec**: [spec.md](./spec.md)

## Summary

A Vite plugin adds a localhost-only file API (`/__cms/*`). An in-app file browser dialog picks PDFs / project files by real absolute path. A `.cmsproj` JSON file stores paths + settings. Open reloads PDFs from paths via the API, then reapplies settings. Last project path is kept in `localStorage` and reopened on reload.

## Technical Context

TypeScript/React/MUI/jotai; Vite 7 (`configureServer` + `configurePreviewServer`); Node `fs/path/os`; no new npm packages.

## Structure

```text
vite-plugin-local-files.ts            # NEW: /__cms/ping|list|file
vite.config.ts / tsconfig.node.json   # register plugin
src/helpers/localFsApi.ts             # client for the API
src/helpers/projectTypes.ts           # .cmsproj schema
src/helpers/buildProjectFile.ts       # atoms -> project
src/helpers/applyProject.ts           # project -> atoms (+ reload PDFs)
src/store/atoms/documentPathsAtom.ts  # absolute paths per role
src/store/atoms/projectMetaAtom.ts    # name + saved path
src/components/molecules/LocalFileDialog.tsx
src/components/molecules/PdfPickerInput.tsx
src/components/molecules/ProjectMenu.tsx
Main/Marker/BookletSettings + App.tsx # wire picker + menu
```

## Security

Server rejects non-local Host, requires `X-CMS-Local: 1`, reads only `.pdf`/`.cmsproj`, writes only `.cmsproj` (<= 5 MB).
