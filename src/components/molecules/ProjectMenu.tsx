import { Alert, Button, Snackbar, Stack, TextField } from '@mui/material';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import NoteAddOutlinedIcon from '@mui/icons-material/NoteAddOutlined';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import SaveAsOutlinedIcon from '@mui/icons-material/SaveAsOutlined';
import { useAtom, useAtomValue, useStore } from 'jotai';
import { useEffect, useRef, useState } from 'react';
import LocalFileDialog, { type LocalFileDialogMode } from './LocalFileDialog';
import { pingLocalFs, readLocalText, writeLocalText } from '../../helpers/localFsApi';
import {
	applyProject,
	buildProjectFile,
	parseProjectFile,
	resetWorkspace,
} from '../../helpers/projectFile';
import {
	documentPathsAtom,
	projectMetaAtom,
	DEFAULT_PROJECT_NAME,
} from '../../store/atoms/projectAtoms';
import mainPDFAtom from '../../store/atoms/mainPDFAtom';
import markerPDFAtom from '../../store/atoms/markerPDFAtom';
import bookletSourcePdfAtom from '../../store/atoms/bookletSourcePdfAtom';

const LAST_PROJECT_KEY = 'cms.lastProject';

type Notice = { severity: 'success' | 'warning' | 'error'; text: string };

const ProjectMenu = () => {
	const store = useStore();
	const [meta, setMeta] = useAtom(projectMetaAtom);
	const paths = useAtomValue(documentPathsAtom);
	const mainPdf = useAtomValue(mainPDFAtom);
	const markerPdf = useAtomValue(markerPDFAtom);
	const bookletPdf = useAtomValue(bookletSourcePdfAtom);
	const [available, setAvailable] = useState<boolean | null>(null);
	const [dialog, setDialog] = useState<LocalFileDialogMode | null>(null);
	const [busy, setBusy] = useState(false);
	const [notice, setNotice] = useState<Notice | null>(null);
	const restoredRef = useRef(false);

	const hasWork = Boolean(mainPdf || markerPdf || bookletPdf);
	const unsavedPaths =
		(mainPdf && !paths.main) || (markerPdf && !paths.marker) || (bookletPdf && !paths.booklet);

	const openFromPath = async (projectPath: string, silent = false) => {
		setBusy(true);
		try {
			const project = parseProjectFile(await readLocalText(projectPath));
			const { missing } = await applyProject(store, project, projectPath);
			localStorage.setItem(LAST_PROJECT_KEY, projectPath);
			if (missing.length > 0) {
				setNotice({
					severity: 'warning',
					text: `Project restored, but ${missing.length} file(s) could not be loaded: ${missing
						.map((m) => `${m.role} (${m.path})`)
						.join(', ')}`,
				});
			} else if (!silent) {
				setNotice({ severity: 'success', text: `Opened "${project.name}"` });
			}
		} catch (err) {
			if (!silent) {
				setNotice({
					severity: 'error',
					text: err instanceof Error ? err.message : 'Could not open project',
				});
			}
		} finally {
			setBusy(false);
		}
	};

	const saveToPath = async (projectPath: string) => {
		setBusy(true);
		try {
			const project = buildProjectFile(store);
			await writeLocalText(projectPath, JSON.stringify(project, null, 2));
			setMeta((prev) => ({ ...prev, path: projectPath }));
			localStorage.setItem(LAST_PROJECT_KEY, projectPath);
			const warn = unsavedPaths
				? ' Some PDFs were picked without a file path and will not auto-reload.'
				: '';
			setNotice({
				severity: warn ? 'warning' : 'success',
				text: `Saved to ${projectPath}.${warn}`,
			});
		} catch (err) {
			setNotice({
				severity: 'error',
				text: err instanceof Error ? err.message : 'Could not save project',
			});
		} finally {
			setBusy(false);
		}
	};

	// Detect the local file service and reopen the last project on page load.
	useEffect(() => {
		let cancelled = false;
		void pingLocalFs().then((info) => {
			if (cancelled) return;
			setAvailable(Boolean(info));
			const last = localStorage.getItem(LAST_PROJECT_KEY);
			if (info && last && !restoredRef.current) {
				restoredRef.current = true;
				void openFromPath(last, true);
			}
		});
		return () => {
			cancelled = true;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const handleNew = () => {
		if (hasWork && !window.confirm('Start a new project? Unsaved changes will be lost.')) return;
		resetWorkspace(store);
		localStorage.removeItem(LAST_PROJECT_KEY);
	};

	const handleSave = () => {
		if (meta.path) void saveToPath(meta.path);
		else setDialog('project-save');
	};

	const disabled = busy || available === false;

	return (
		<>
			<Stack
				direction="row"
				spacing={1}
				alignItems="center"
				flexWrap="wrap"
				useFlexGap
				sx={{ mb: 1.5 }}
			>
				<TextField
					size="small"
					label="Project name"
					value={meta.name}
					onChange={(e) => setMeta((prev) => ({ ...prev, name: e.target.value }))}
					onBlur={() =>
						setMeta((prev) => ({ ...prev, name: prev.name.trim() || DEFAULT_PROJECT_NAME }))
					}
					sx={{ minWidth: 220 }}
				/>
				<Button size="small" startIcon={<NoteAddOutlinedIcon />} onClick={handleNew} disabled={busy}>
					New
				</Button>
				<Button
					size="small"
					startIcon={<FolderOpenOutlinedIcon />}
					onClick={() => setDialog('project-open')}
					disabled={disabled}
				>
					Open
				</Button>
				<Button
					size="small"
					variant="contained"
					startIcon={<SaveOutlinedIcon />}
					onClick={handleSave}
					disabled={disabled}
				>
					Save
				</Button>
				<Button
					size="small"
					startIcon={<SaveAsOutlinedIcon />}
					onClick={() => setDialog('project-save')}
					disabled={disabled}
				>
					Save as…
				</Button>
			</Stack>
			{available === false && (
				<Alert severity="info" sx={{ mb: 1.5 }}>
					Project save/open needs the local file service. Start the app with{' '}
					<code>npm run dev</code> or <code>npm run preview</code>.
				</Alert>
			)}
			<LocalFileDialog
				open={dialog !== null}
				mode={dialog ?? 'project-open'}
				defaultFileName={meta.name}
				onClose={() => setDialog(null)}
				onSelect={(p) => {
					const mode = dialog;
					setDialog(null);
					if (mode === 'project-save') void saveToPath(p);
					else void openFromPath(p);
				}}
			/>
			<Snackbar
				open={notice !== null}
				autoHideDuration={notice?.severity === 'success' ? 4000 : 10000}
				onClose={() => setNotice(null)}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
			>
				{notice ? (
					<Alert severity={notice.severity} onClose={() => setNotice(null)} sx={{ maxWidth: 640 }}>
						{notice.text}
					</Alert>
				) : undefined}
			</Snackbar>
		</>
	);
};

export default ProjectMenu;
