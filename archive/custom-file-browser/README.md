# Archived custom file browser

This folder keeps the in-app file browser that used a localhost Vite API (`/__cms/*`) to list and read disk paths.

It is no longer used. Opening PDFs and `.cmsproj` files now uses the browser file dialog. Saving a project uses `showSaveFilePicker` when the browser provides it, otherwise a download.

The archived dialog could enter a render loop: its open effect depended on `t` from `useI18n()`, and that function was recreated on every render.
