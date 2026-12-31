import {
	Alert,
	Button,
	DialogActions,
	DialogContent,
	DialogTitle,
	IconButton,
	List,
	ListItemButton,
	ListItemIcon,
	ListItemText,
	Stack,
	TextField,
	Tooltip,
} from '@mui/material';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import StorageOutlinedIcon from '@mui/icons-material/StorageOutlined';
import { useCallback, useEffect, useState } from 'react';
import {
	listLocalDir,
	pingLocalFs,
	ROOTS_DIR,
	type LocalFsInfo,
	type LocalFsListing,
} from './localFsApi';
import { PROJECT_EXTENSION } from '../../helpers/projectFile';
import { useI18n } from '../../i18n/useI18n';
import AppDialog from '../../src/components/molecules/AppDialog';

export type LocalFileDialogMode = 'pdf' | 'project-open' | 'project-save';

type LocalFileDialogProps = {
	open: boolean;
	mode: LocalFileDialogMode;
	defaultFileName?: string;
	onClose: () => void;
	onSelect: (absolutePath: string) => void;
};

const LAST_DIR_KEY = 'cms.lastDir';

const sanitizeFileName = (name: string): string => {
	const cleaned = Array.from(name, (ch) =>
		ch.charCodeAt(0) < 32 || '<>:"/\\|?*'.includes(ch) ? '_' : ch
	)
		.join('')
		.trim();
	const base = cleaned || 'project';
	return base.toLowerCase().endsWith(PROJECT_EXTENSION) ? base : `${base}${PROJECT_EXTENSION}`;
};

const LocalFileDialog = ({
	open,
	mode,
	defaultFileName,
	onClose,
	onSelect,
}: LocalFileDialogProps) => {
	const { t } = useI18n();
	const [info, setInfo] = useState<LocalFsInfo | null>(null);
	const [listing, setListing] = useState<LocalFsListing | null>(null);
	const [address, setAddress] = useState('');
	const [fileName, setFileName] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(false);

	const wantedExt = mode === 'pdf' ? '.pdf' : PROJECT_EXTENSION;

	const navigate = useCallback(async (dir: string) => {
		setLoading(true);
		setError(null);
		try {
			const result = await listLocalDir(dir);
			setListing(result);
			setAddress(result.dir === ROOTS_DIR ? '' : result.dir);
			if (result.dir !== ROOTS_DIR) localStorage.setItem(LAST_DIR_KEY, result.dir);
		} catch (err) {
			setError(err instanceof Error ? err.message : t('couldNotOpenFolder'));
		} finally {
			setLoading(false);
		}
	}, [t]);

	useEffect(() => {
		if (!open) return;
		let cancelled = false;
		setFileName(defaultFileName ? sanitizeFileName(defaultFileName) : '');
		void (async () => {
			const serverInfo = await pingLocalFs();
			if (cancelled) return;
			setInfo(serverInfo);
			if (!serverInfo) {
				setError(t('localFsUnavailable'));
				return;
			}
			const start = localStorage.getItem(LAST_DIR_KEY) || serverInfo.home;
			await navigate(start);
			if (cancelled) return;
		})();
		return () => {
			cancelled = true;
		};
	}, [open, defaultFileName, navigate, t]);

	const visible = (listing?.entries ?? []).filter(
		(e) => e.kind === 'dir' || e.name.toLowerCase().endsWith(wantedExt)
	);

	const join = (dir: string, name: string) =>
		dir.endsWith('\\') || dir.endsWith('/') ? `${dir}${name}` : `${dir}${info?.sep ?? '/'}${name}`;

	const handleSave = () => {
		if (!listing || listing.dir === ROOTS_DIR) {
			setError(t('openFolderFirst'));
			return;
		}
		const name = sanitizeFileName(fileName);
		const exists = listing.entries.some(
			(e) => e.kind === 'file' && e.name.toLowerCase() === name.toLowerCase()
		);
		if (exists && !window.confirm(t('replaceFileConfirm', { name }))) return;
		onSelect(join(listing.dir, name));
	};

	return (
		<AppDialog open={open} onClose={onClose} fullWidth maxWidth="sm">
			<DialogTitle>
				{mode === 'pdf'
					? t('choosePdf')
					: mode === 'project-save'
						? t('saveProjectTitle')
						: t('openProjectTitle')}
			</DialogTitle>
			<DialogContent dividers>
				<Stack spacing={1.25}>
					<Stack direction="row" spacing={0.5} alignItems="center">
						<Tooltip title={t('upOneLevel')}>
							<span>
								<IconButton
									size="small"
									disabled={!listing?.parent}
									onClick={() => listing?.parent && void navigate(listing.parent)}
								>
									<ArrowUpwardIcon fontSize="small" />
								</IconButton>
							</span>
						</Tooltip>
						<Tooltip title={t('homeFolder')}>
							<span>
								<IconButton
									size="small"
									disabled={!info}
									onClick={() => info && void navigate(info.home)}
								>
									<HomeOutlinedIcon fontSize="small" />
								</IconButton>
							</span>
						</Tooltip>
						{info?.platform === 'win32' && (
							<Tooltip title={t('drives')}>
								<IconButton size="small" onClick={() => void navigate(ROOTS_DIR)}>
									<StorageOutlinedIcon fontSize="small" />
								</IconButton>
							</Tooltip>
						)}
						<TextField
							size="small"
							fullWidth
							value={address}
							onChange={(e) => setAddress(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === 'Enter' && address.trim()) void navigate(address.trim());
							}}
							placeholder={t('folderPathPlaceholder')}
							inputProps={{ 'aria-label': t('folderPath') }}
						/>
					</Stack>

					{error && <Alert severity="error">{error}</Alert>}

					<List
						dense
						sx={{
							height: 320,
							overflow: 'auto',
							border: '1px solid',
							borderColor: 'divider',
							borderRadius: 1,
							opacity: loading ? 0.6 : 1,
						}}
					>
						{visible.length === 0 && !loading && !error && (
							<ListItemText
								sx={{ px: 2, py: 1 }}
								secondary={t('noFoldersOrFiles', { ext: wantedExt })}
							/>
						)}
						{visible.map((entry) => (
							<ListItemButton
								key={entry.path}
								selected={mode === 'project-save' && entry.name === fileName}
								onClick={() => {
									if (entry.kind === 'dir') void navigate(entry.path);
									else if (mode === 'project-save') setFileName(entry.name);
									else onSelect(entry.path);
								}}
							>
								<ListItemIcon sx={{ minWidth: 36 }}>
									{entry.kind === 'dir' ? (
										<FolderOutlinedIcon fontSize="small" />
									) : mode === 'pdf' ? (
										<PictureAsPdfOutlinedIcon fontSize="small" />
									) : (
										<InsertDriveFileOutlinedIcon fontSize="small" />
									)}
								</ListItemIcon>
								<ListItemText primary={entry.name} />
							</ListItemButton>
						))}
					</List>

					{mode === 'project-save' && (
						<TextField
							size="small"
							label={t('fileName')}
							value={fileName}
							onChange={(e) => setFileName(e.target.value)}
							onKeyDown={(e) => {
								if (e.key === 'Enter') handleSave();
							}}
							helperText={t('savedAsInFolder', { ext: PROJECT_EXTENSION })}
						/>
					)}
				</Stack>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>{t('cancel')}</Button>
				{mode === 'project-save' && (
					<Button variant="contained" onClick={handleSave} disabled={!listing || !info}>
						{t('save')}
					</Button>
				)}
			</DialogActions>
		</AppDialog>
	);
};

export default LocalFileDialog;
