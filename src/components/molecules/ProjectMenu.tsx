import {
	Alert,
	Box,
	Button,
	DialogActions,
	DialogContent,
	DialogTitle,
	Divider,
	ListItemIcon,
	ListItemText,
	Menu,
	MenuItem,
	Snackbar,
	Stack,
	Typography,
} from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import NoteAddOutlinedIcon from '@mui/icons-material/NoteAddOutlined';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import SaveAsOutlinedIcon from '@mui/icons-material/SaveAsOutlined';
import { useAtomValue, useStore } from 'jotai';
import { useRef, useState, type MouseEvent } from 'react';
import { useI18n } from '../../i18n/useI18n';
import AppDialog from './AppDialog';
import {
	applyProject,
	buildProjectBytes,
	parseProjectBytes,
	resetWorkspace,
	PROJECT_EXTENSION,
	type ApplyResult,
} from '../../helpers/projectFile';
import { projectMetaAtom, untitledProjectName } from '../../store/atoms/projectAtoms';
import mainPDFAtom from '../../store/atoms/mainPDFAtom';
import markerPDFAtom from '../../store/atoms/markerPDFAtom';
import bookletSourcePdfAtom from '../../store/atoms/bookletSourcePdfAtom';
import cardsDeckAtom from '../../store/atoms/cardsDeckAtom';
import cardsLayoutAtom from '../../store/atoms/cardsLayoutAtom';
import imageCutterAtom from '../../store/atoms/imageCutterAtom';
import { loadBookletSourceMeta } from '../../helpers/loadBookletSourceMeta';
import { arrayBufferBytes } from '../../helpers/arrayBufferBytes';

type Notice = { severity: 'success' | 'warning' | 'error'; text: string };

type ProjectFilePickerWindow = Window & {
	showSaveFilePicker?: (options: {
		suggestedName?: string;
		types?: { description: string; accept: Record<string, string[]> }[];
	}) => Promise<FileSystemFileHandle>;
	showOpenFilePicker?: (options: {
		id?: string;
		multiple?: boolean;
		excludeAcceptAllOption?: boolean;
		types?: { description: string; accept: Record<string, string[]> }[];
	}) => Promise<FileSystemFileHandle[]>;
};

const PROJECT_OPEN_ACCEPT =
	'.cmsproj,.CMSPROJ,application/octet-stream,application/json,*/*';

const visuallyHiddenInputSx = {
	position: 'fixed',
	top: -1000,
	left: 0,
	width: 1,
	height: 1,
	opacity: 0,
	overflow: 'hidden',
} as const;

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
	const trimmed = name.trim() || untitledProjectName();
	return trimmed.toLowerCase().endsWith(PROJECT_EXTENSION)
		? trimmed
		: `${trimmed}${PROJECT_EXTENSION}`;
};

const projectNameFromFile = (fileName: string) => {
	const trimmed = fileName.trim();
	const withoutExt = trimmed.toLowerCase().endsWith(PROJECT_EXTENSION)
		? trimmed.slice(0, -PROJECT_EXTENSION.length)
		: trimmed;
	return withoutExt.trim() || untitledProjectName();
};

const ProjectMenu = () => {
	const { t } = useI18n();
	const store = useStore();
	const meta = useAtomValue(projectMetaAtom);
	const mainPdf = useAtomValue(mainPDFAtom);
	const markerPdf = useAtomValue(markerPDFAtom);
	const bookletPdf = useAtomValue(bookletSourcePdfAtom);
	const cardsDeck = useAtomValue(cardsDeckAtom);
	const cardsLayout = useAtomValue(cardsLayoutAtom);
	const imageCutter = useAtomValue(imageCutterAtom);
	const [busy, setBusy] = useState(false);
	const [notice, setNotice] = useState<Notice | null>(null);
	const [missing, setMissing] = useState<ApplyResult['missing']>([]);
	const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
	const openInputRef = useRef<HTMLInputElement>(null);
	const reselectInputRef = useRef<HTMLInputElement>(null);
	const reselectRoleRef = useRef<string | null>(null);
	const menuOpen = Boolean(menuAnchor);

	const hasWork = Boolean(
		mainPdf ||
			markerPdf ||
			bookletPdf ||
			cardsDeck.length > 0 ||
			cardsLayout.sharedBack ||
			Boolean(imageCutter.source)
	);

	const closeMenu = () => setMenuAnchor(null);

	const toggleMenu = (event: MouseEvent<HTMLButtonElement>) => {
		setMenuAnchor((prev) => (prev ? null : event.currentTarget));
	};

	const reportOpen = (
		name: string,
		missingFiles: ApplyResult['missing'],
		silent: boolean
	) => {
		if (missingFiles.length > 0) {
			setMissing(missingFiles);
			setNotice({
				severity: 'warning',
				text: t('projectRestoredMissing', { count: missingFiles.length }),
			});
		} else if (!silent) {
			setNotice({ severity: 'success', text: t('openedProject', { name }) });
		}
	};

	const openFromBytes = async (bytes: Uint8Array, silent = false) => {
		setBusy(true);
		try {
			const opened = await parseProjectBytes(bytes);
			const { missing: missingFiles } = await applyProject(store, opened, null);
			reportOpen(opened.name, missingFiles, silent);
		} catch (err) {
			if (!silent) {
				setNotice({
					severity: 'error',
					text: err instanceof Error ? err.message : t('couldNotOpenProject'),
				});
			}
		} finally {
			setBusy(false);
		}
	};

	const saveBytesInBrowser = async () => {
		setBusy(true);
		try {
			const suggestedName = projectFileName(meta.name);
			const picker = (window as ProjectFilePickerWindow).showSaveFilePicker;
			if (picker) {
				try {
					const handle = await picker({
						suggestedName,
						types: [
							{
								description: t('projectFileDescription'),
								accept: { 'application/octet-stream': [PROJECT_EXTENSION] },
							},
						],
					});
					const chosenName = projectNameFromFile(handle.name);
					store.set(projectMetaAtom, (prev) => ({ ...prev, name: chosenName }));
					const bytes = await buildProjectBytes(store);
					const writable = await handle.createWritable();
					await writable.write(arrayBufferBytes(bytes));
					await writable.close();
					setNotice({
						severity: 'success',
						text: t('savedFile', { name: projectFileName(chosenName) }),
					});
					return;
				} catch (err) {
					if (err instanceof DOMException && err.name === 'AbortError') {
						setNotice({ severity: 'error', text: t('saveCancelled') });
						return;
					}
				}
			}
			const bytes = await buildProjectBytes(store);
			downloadBytes(bytes, suggestedName);
			setNotice({
				severity: 'success',
				text: t('downloadedFile', { name: suggestedName }),
			});
		} catch (err) {
			setNotice({
				severity: 'error',
				text: err instanceof Error ? err.message : t('couldNotSaveProject'),
			});
		} finally {
			setBusy(false);
		}
	};

	const handleNew = () => {
		if (hasWork && !window.confirm(t('newProjectConfirm'))) return;
		resetWorkspace(store);
		setMissing([]);
	};

	const handleOpen = () => {
		const picker = (window as ProjectFilePickerWindow).showOpenFilePicker;
		if (picker) {
			void (async () => {
				try {
					const [handle] = await picker({
						id: 'pnp-studio-project',
						multiple: false,
						excludeAcceptAllOption: false,
						types: [
							{
								description: t('projectFileDescription'),
								accept: {
									'application/octet-stream': ['.cmsproj', '.CMSPROJ'],
								},
							},
						],
					});
					if (!handle) return;
					await handleBrowserOpen(await handle.getFile());
				} catch (err) {
					if (err instanceof DOMException && err.name === 'AbortError') return;
					openInputRef.current?.click();
				}
			})();
			return;
		}
		openInputRef.current?.click();
	};

	const handleSave = () => {
		void saveBytesInBrowser();
	};

	const handleBrowserOpen = async (file: File | undefined) => {
		if (!file) return;
		try {
			const bytes = new Uint8Array(await file.arrayBuffer());
			await openFromBytes(bytes);
		} catch (err) {
			setNotice({
				severity: 'error',
				text: err instanceof Error ? err.message : t('couldNotOpenProject'),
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

	const runMenuAction = (action: () => void) => {
		closeMenu();
		action();
	};

	return (
		<>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					minHeight: 40,
				}}
			>
				<Button
					id="project-file-menu-button"
					aria-controls={menuOpen ? 'project-file-menu' : undefined}
					aria-haspopup="true"
					aria-expanded={menuOpen}
					onClick={toggleMenu}
					disabled={busy}
					endIcon={<ArrowDropDownIcon />}
					sx={{
						minWidth: 0,
						minHeight: 36,
						px: 1.25,
						flexShrink: 0,
						color: 'text.primary',
						bgcolor: menuOpen ? 'action.selected' : 'transparent',
						'&:hover': { bgcolor: 'action.hover' },
					}}
				>
					{t('fileMenu')}
				</Button>
				<Menu
					id="project-file-menu"
					anchorEl={menuAnchor}
					open={menuOpen}
					onClose={closeMenu}
					MenuListProps={{ 'aria-labelledby': 'project-file-menu-button', dense: true }}
					anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
					transformOrigin={{ vertical: 'top', horizontal: 'left' }}
					slotProps={{
						paper: {
							sx: { minWidth: 200, mt: 0.5 },
						},
					}}
				>
					<MenuItem onClick={() => runMenuAction(handleNew)} disabled={busy}>
						<ListItemIcon>
							<NoteAddOutlinedIcon fontSize="small" />
						</ListItemIcon>
						<ListItemText>{t('newProject')}</ListItemText>
					</MenuItem>
					<MenuItem
						onClick={() => {
							handleOpen();
							closeMenu();
						}}
						disabled={busy}
					>
						<ListItemIcon>
							<FolderOpenOutlinedIcon fontSize="small" />
						</ListItemIcon>
						<ListItemText>{t('openProject')}</ListItemText>
					</MenuItem>
					<Divider />
					<MenuItem onClick={() => runMenuAction(handleSave)} disabled={busy}>
						<ListItemIcon>
							<SaveOutlinedIcon fontSize="small" />
						</ListItemIcon>
						<ListItemText>{t('saveProject')}</ListItemText>
					</MenuItem>
					<MenuItem onClick={() => runMenuAction(handleSave)} disabled={busy}>
						<ListItemIcon>
							<SaveAsOutlinedIcon fontSize="small" />
						</ListItemIcon>
						<ListItemText>{t('saveProjectAs')}</ListItemText>
					</MenuItem>
				</Menu>
			</Box>
			<input
				ref={openInputRef}
				type="file"
				accept={PROJECT_OPEN_ACCEPT}
				aria-hidden="true"
				tabIndex={-1}
				style={visuallyHiddenInputSx}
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
				aria-hidden="true"
				tabIndex={-1}
				style={visuallyHiddenInputSx}
				onChange={(e) => {
					const file = e.target.files?.[0];
					const role = reselectRoleRef.current;
					e.target.value = '';
					reselectRoleRef.current = null;
					if (file && role) {
						void applyReselectedPdf(role, file).catch((err) => {
							setNotice({
								severity: 'error',
								text: err instanceof Error ? err.message : t('couldNotLoadPdf'),
							});
						});
					}
				}}
			/>
			<AppDialog open={missing.length > 0} onClose={() => setMissing([])}>
				<DialogTitle>{t('reselectMissingTitle')}</DialogTitle>
				<DialogContent>
					<Typography variant="body2" sx={{ mb: 1.5 }}>
						{t('reselectMissingBody')}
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
									{t('chooseFile')}
								</Button>
							</Stack>
						))}
					</Stack>
				</DialogContent>
				<DialogActions>
					<Button onClick={() => setMissing([])}>{t('close')}</Button>
				</DialogActions>
			</AppDialog>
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
