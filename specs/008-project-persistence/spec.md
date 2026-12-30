# Feature Specification: Project Create / Save / Load

**Feature Branch**: `008-project-persistence`

**Created**: 2026-10-09

**Status**: Draft

**Input**: User description: "Project create/save/load that stores all configurations and PDF paths so the user can restore everything without reloading. User can rename the project before saving; user chooses the save location; the project stores PDF paths (not content), overlay position relative to the main PDF, cut rectangles and cut option, printer compensation, and any metadata needed to reload. Loading: user selects the project file; the system reads it, automatically re-selects the PDFs from their paths, reapplies every option, and leaves the app as the user left it. A new file type may be created."

## Clarifications

### Session 2026-10-09

- Q: Browsers cannot expose or reopen real file paths. How are paths resolved? → A: **Local server mode** — the app runs through the project's Vite dev/preview server, which exposes a small localhost-only file API. PDFs and project files are chosen through an in-app file browser that works with real absolute paths, in any browser.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Save a project (Priority: P1)

The user has loaded PDFs and tuned the overlay, cuts and printer compensation. They optionally rename the project, press Save, choose the folder/file name for the project file, and the project is written there.

**Independent Test**: Configure workspace → rename → Save → pick location → file exists with the chosen name.

**Acceptance Scenarios**:

1. **Given** a configured workspace, **When** the user edits the project name and saves, **Then** they choose the save location and the project file is written using that location and name.
2. **Given** the project was already saved, **When** the user presses Save again, **Then** the same file is updated; **Save as…** lets them pick a new location.
3. **Given** saving fails (permission, disk), **Then** a clear error is shown and the workspace is unchanged.

### User Story 2 - Open a project and restore everything (Priority: P1)

The user opens a project file by selecting it. The system reads it, reloads the main, marker and booklet PDFs from the stored paths automatically, and restores every option so the app looks exactly as the user left it.

**Independent Test**: Save → New → Open file → PDFs back, overlay position, cuts, compensation, booklet layout, active tab all restored without selecting any PDF.

**Acceptance Scenarios**:

1. **Given** a saved project whose PDFs still exist at the stored paths, **When** the user opens it, **Then** all PDFs reload automatically and all options are reapplied as if just done by the user.
2. **Given** a stored PDF path no longer exists, **When** opening, **Then** everything else is restored and the missing file(s) are named in a warning.
3. **Given** an invalid/corrupt project file, **Then** an error is shown and the current workspace is unchanged.

### User Story 3 - Resume after browser reload (Priority: P1)

After refreshing the page, the last saved/opened project is reopened automatically.

**Acceptance Scenarios**:

1. **Given** the user previously saved/opened a project, **When** the app reloads, **Then** that project is reopened automatically without any picking.

### User Story 4 - Create a new project (Priority: P2)

New clears PDFs and resets all options to defaults (confirming first if work is loaded).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Users MUST be able to create a new project (clears documents, resets options; confirm when work is loaded).
- **FR-002**: Users MUST be able to rename the project before saving.
- **FR-003**: On save, users MUST choose the destination folder/file name through a file browser.
- **FR-004**: The project file MUST store: absolute paths of main, marker and booklet PDFs (never PDF content); overlay position/rotation relative to the main PDF; cut option and cut rectangles; printer compensation (odd/even offset, rotation, skew); booklet gap and content height; active workspace tab; project name; format version.
- **FR-005**: Users MUST be able to open a project by selecting a project file.
- **FR-006**: Opening MUST automatically reload the PDFs from stored paths with no re-selection, then reapply all stored options.
- **FR-007**: Missing PDFs MUST NOT block restoring everything else; missing paths are reported.
- **FR-008**: PDF selection MUST record the real absolute path so it can be stored.
- **FR-009**: The last saved/opened project MUST reopen automatically on page reload.
- **FR-010**: The project uses a dedicated file type `.cmsproj` (JSON, versioned).
- **FR-011**: The local file API MUST be reachable only from localhost, restrict reads to `.pdf` / `.cmsproj`, and restrict writes to `.cmsproj`.

### Key Entities

- **Project file (`.cmsproj`)**: name, version, saved-at, active tab, document paths, settings snapshot.
- **Document paths**: main, marker, booklet absolute paths.
- **Settings snapshot**: overlay offset + rotation, cut enable + rectangles, printer compensation, booklet gap + content height.

## Success Criteria *(mandatory)*

- **SC-001**: After Open, a user with main+marker PDFs reaches the same workspace in one action (selecting the project file) with zero PDF selections.
- **SC-002**: Numeric settings restore exactly after a save→open cycle.
- **SC-003**: Reloading the page returns to the last project without any user action.
- **SC-004**: A failed open or save leaves the current workspace unchanged.
- **SC-005**: Project files stay small (no PDF content) and save instantly.

## Assumptions

- The app is run through `npm run dev` / `npm run preview` on the user's own machine; a static host without the local API falls back to plain file inputs (paths cannot be stored; projects will warn).
- PDFs remain at their stored paths between sessions.
- Printer calibration scan images are out of scope.
- No encryption; no cloud sync.
