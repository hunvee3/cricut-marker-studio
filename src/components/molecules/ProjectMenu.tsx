import {
	Alert,
	Box,
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Snackbar,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import NoteAddOutlinedIcon from '@mui/icons-material/NoteAddOutlined';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import SaveAsOutlinedIcon from '@mui/icons-material/SaveAsOutlined';
import { useAtom, useAtomValue, useStore } from 'jotai';
import { useEffect, useRef, useState } from 'react';
import LocalFileDialog, { type LocalFileDialogMode } from './LocalFileDialog';
import {
	pingLocalFs,
	readLocalBytes,
	writeLocalBytes,
} from '../../helpers/localFsApi';
import {
	applyProject,
	buildProjectBytes,
	parseProjectBytes,
	resetWorkspace,
	PROJECT_EXTENSION,
	type ApplyResult,
} from '../../helpers/projectFile';
import {
	documentPathsAtom,
	projectMetaAtom,
	DEFAULT_PROJECT_NAME,
} from '../../store/atoms/projectAtoms';
import mainPDFAtom from '../../store/atoms/mainPDFAtom';
import markerPDFAtom from '../../store/atoms/markerPDFAtom';
import bookletSourcePdfAtom from '../../store/atoms/bookletSourcePdfAtom';
import { loadBookletSourceMeta } from '../../helpers/loadBookletSourceMeta';
import { arrayBufferBytes } from '../../helpers/arrayBufferBytes';

const actionButtonSx = {
	minWidth: 0,
	px: { xs: 0.5, sm: 1.25 },
	'& .MuiButton-startIcon': { mr: { xs: 0.25, sm: 0.75 } },
} as const;

const LAST_PROJECT_KEY = 'cms.lastProject';

type Notice = { severity: 'success' | 'warning' | 'error'; text: string };

type SaveFilePickerWindow = Window & {
	showSaveFilePicker?: (options: {
		suggestedName?: string;
		types?: { description: string; accept: Record<string, string[]> }[];
	}) => Promise<FileSystemFileHandle>;
};

const downloadBytes = (bytes: Uint8Array, fileName: string) => {
	const blob = new Blob([arrayBufferBytes(bytes)], { type: 'application/octet-stream' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = fileName;
	a.click();
	URL.revokeObjectURL(url);
};

const projectFileName = (name: string) => {
	const trimmed = name.trim() || DEFAULT_PROJECT_NAME;
	return trimmed.toLowerCase().endsWith(PROJECT_EXTENSION)
		? trimmed
		: `${trimmed}${PROJECT_EXTENSION}`;
};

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
	const [missing, setMissing] = useState<ApplyResult['missing']>([]);
	const restoredRef = useRef(false);
	const openInputRef = useRef<HTMLInputElement>(null);
	const reselectInputRef = useRef<HTMLInputElement>(null);
	const reselectRoleRef = useRef<string | null>(null);

	const hasWork = Boolean(mainPdf || markerPdf || bookletPdf);
	const unsavedPaths =
		available === true &&
		((mainPdf && !paths.main) || (markerPdf && !paths.marker) || (bookletPdf && !paths.booklet));

	const reportOpen = (
		name: string,
		missingFiles: ApplyResult['missing'],
		silent: boolean
	) => {
		if (missingFiles.length > 0) {
			setMissing(missingFiles);
			setNotice({
				severity: 'warning',
				text: `Project restored, but ${missingFiles.length} PDF(s) could not be loaded. Re-select each missing file by name.`,
			});
		} else if (!silent) {
			setNotice({ severity: 'success', text: `Opened "${name}"` });
		}
	};

	const openFromBytes = async (
		bytes: Uint8Array,
		projectPath: string | null,
		silent = false
	) => {
		setBusy(true);
		try {
			const opened = await parseProjectBytes(bytes);
			const { missing: missingFiles } = await applyProject(store, opened, projectPath);
			if (projectPath) localStorage.setItem(LAST_PROJECT_KEY, projectPath);
			else localStorage.removeItem(LAST_PROJECT_KEY);
			reportOpen(opened.name, missingFiles, silent);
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

	const openFromPath = async (projectPath: string, silent = false) => {
		try {
			const bytes = await readLocalBytes(projectPath);
			await openFromBytes(bytes, projectPath, silent);
		} catch (err) {
			if (!silent) {
				setNotice({
					severity: 'error',
					text: err instanceof Error ? err.message : 'Could not open project',
				});
			}
		}
	};

	const saveBytesLocally = async (projectPath: string) => {
		setBusy(true);
		try {
			const bytes = await buildProjectBytes(store);
			await writeLocalBytes(projectPath, bytes);
			setMeta((prev) => ({ ...prev, path: projectPath }));
			localStorage.setItem(LAST_PROJECT_KEY, projectPath);
			const warn = unsavedPaths
				? ' Some PDFs were picked without a file path; the project file still contains the PDF bytes.'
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

	const saveBytesInBrowser = async () => {
		setBusy(true);
		try {
			const bytes = await buildProjectBytes(store);
			const fileName = projectFileName(meta.name);
			const picker = (window as SaveFilePickerWindow).showSaveFilePicker;
			if (picker) {
				try {
					const handle = await picker({
						suggestedName: fileName,
						types: [
							{
								description: 'Cricut Marker Studio project',
								accept: { 'application/octet-stream': [PROJECT_EXTENSION] },
							},
						],
					});
					const writable = await handle.createWritable();
					await writable.write(arrayBufferBytes(bytes));
					await writable.close();
					setNotice({ severity: 'success', text: `Saved "${fileName}"` });
					return;
				} catch (err) {
					if (err instanceof DOMException && err.name === 'AbortError') {
						setNotice({ severity: 'error', text: 'Save cancelled.' });
						return;
					}
				}
			}
			downloadBytes(bytes, fileName);
			setNotice({
				severity: 'success',
				text: `Downloaded "${fileName}". Keep this file to reopen the project.`,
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
		setMissing([]);
	};

	const handleOpen = () => {
		if (available) setDialog('project-open');
		else openInputRef.current?.click();
	};

	const handleSave = () => {
		if (available) {
			if (meta.path) void saveBytesLocally(meta.path);
			else setDialog('project-save');
			return;
		}
		void saveBytesInBrowser();
	};

	const handleSaveAs = () => {
		if (available) setDialog('project-save');
		else void saveBytesInBrowser();
	};

	const handleBrowserOpen = async (file: File | undefined) => {
		if (!file) return;
		try {
			const bytes = new Uint8Array(await file.arrayBuffer());
			await openFromBytes(bytes, null);
		} catch (err) {
			setNotice({
				severity: 'error',
				text: err instanceof Error ? err.message : 'Could not open project',
			});
		}
	};

	const applyReselectedPdf = async (role: string, file: File) => {
		if (role === 'Main PDF') {
			const prev = store.get(mainPDFAtom);
			if (prev?.url) URL.revokeObjectURL(prev.url);
			store.set(mainPDFAtom, { file, url: URL.createObjectURL(file) });
		} else if (role === 'Marker PDF') {
			const prev = store.get(markerPDFAtom);
			if (prev?.url) URL.revokeObjectURL(prev.url);
			store.set(markerPDFAtom, { file, url: URL.createObjectURL(file) });
		} else if (role === 'Booklet PDF') {
			const metaPdf = await loadBookletSourceMeta(file);
			const prev = store.get(bookletSourcePdfAtom);
			if (prev?.url) URL.revokeObjectURL(prev.url);
			store.set(bookletSourcePdfAtom, {
				file,
				url: URL.createObjectURL(file),
				...metaPdf,
			});
		}
		setMissing((prev) => prev.filter((item) => item.role !== role));
	};

	return (
		<>
			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: '1fr', sm: 'minmax(160px, 1fr) auto' },
					gap: 1,
					alignItems: 'center',
					mb: 1.25,
				}}
			>
				<TextField
					size="small"
					fullWidth
					label="Project name"
					value={meta.name}
					onChange={(e) => setMeta((prev) => ({ ...prev, name: e.target.value }))}
					onBlur={() =>
						setMeta((prev) => ({ ...prev, name: prev.name.trim() || DEFAULT_PROJECT_NAME }))
					}
				/>
				<Box
					sx={{
						display: 'grid',
						gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
						gap: 0.75,
						width: { xs: '100%', sm: 'auto' },
					}}
				>
					<Button
						size="small"
						startIcon={<NoteAddOutlinedIcon />}
						onClick={handleNew}
						disabled={busy}
						sx={actionButtonSx}
					>
						New
					</Button>
					<Button
						size="small"
						startIcon={<FolderOpenOutlinedIcon />}
						onClick={handleOpen}
						disabled={busy}
						sx={actionButtonSx}
					>
						Open
					</Button>
					<Button
						size="small"
						variant="contained"
						startIcon={<SaveOutlinedIcon />}
						onClick={handleSave}
						disabled={busy}
						sx={actionButtonSx}
					>
						Save
					</Button>
					<Button
						size="small"
						startIcon={<SaveAsOutlinedIcon />}
						onClick={handleSaveAs}
						disabled={busy}
						sx={actionButtonSx}
					>
						Save as
					</Button>
				</Box>
			</Box>
			{available === false && (
				<Alert severity="info" sx={{ mb: 1.25, py: 0.25 }}>
					Save downloads a .cmsproj file that includes the loaded PDFs.
				</Alert>
			)}
			<input
				ref={openInputRef}
				type="file"
				accept=".cmsproj,application/octet-stream,application/json"
				hidden
				onChange={(e) => {
					const file = e.target.files?.[0];
					e.target.value = '';
					void handleBrowserOpen(file);
				}}
			/>
			<input
				ref={reselectInputRef}
				type="file"
				accept="application/pdf,.pdf"
				hidden
				onChange={(e) => {
					const file = e.target.files?.[0];
					const role = reselectRoleRef.current;
					e.target.value = '';
					reselectRoleRef.current = null;
					if (file && role) {
						void applyReselectedPdf(role, file).catch((err) => {
							setNotice({
								severity: 'error',
								text: err instanceof Error ? err.message : 'Could not load PDF',
							});
						});
					}
				}}
			/>
			<LocalFileDialog
				open={dialog !== null}
				mode={dialog ?? 'project-open'}
				defaultFileName={meta.name}
				onClose={() => setDialog(null)}
				onSelect={(p) => {
					const mode = dialog;
					setDialog(null);
					if (mode === 'project-save') void saveBytesLocally(p);
					else void openFromPath(p);
				}}
			/>
			<Dialog open={missing.length > 0} onClose={() => setMissing([])}>
				<DialogTitle>Re-select missing PDFs</DialogTitle>
				<DialogContent>
					<Typography variant="body2" sx={{ mb: 1.5 }}>
						This older project file stores PDF paths, not the PDF bytes. Choose
						each missing file to finish restoring the workspace.
					</Typography>
					<Stack spacing={1}>
						{missing.map((item) => (
							<Stack
								key={`${item.role}-${item.path}`}
								direction="row"
								spacing={1}
								alignItems="center"
							>
								<Typography variant="body2" sx={{ flex: 1 }}>
									{item.role}: {item.path.split(/[\\/]/).pop() || item.path}
								</Typography>
								<Button
									size="small"
									onClick={() => {
										reselectRoleRef.current = item.role;
										reselectInputRef.current?.click();
									}}
								>
									Choose file
								</Button>
							</Stack>
						))}
					</Stack>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setMissing([])}>Close</Button>
				</DialogActions>
			</Dialog>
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
