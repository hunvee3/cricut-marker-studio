import {
	Alert,
	Box,
	Button,
	DialogActions,
	DialogContent,
	DialogTitle,
	IconButton,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import LockOpenOutlinedIcon from '@mui/icons-material/LockOpenOutlined';
import { useMemo, useRef, useState } from 'react';
import FieldWithHelp, { HelpLabel } from '../../atoms/FieldWithHelp';
import OptionHelp from '../../atoms/OptionHelp';
import AppDialog from '../../molecules/AppDialog';
import ImageCutterPreview, {
	type ImageCutterViewState,
} from '../../molecules/ImageCutterPreview';
import type { CutterSettings } from '../../../cards/imageCutterTypes';
import { cropCutterPieces } from '../../../helpers/imageCutterCrop';
import {
	addCutLine,
	buildRegularGrid,
	deleteCutLine,
	moveCutLine,
	viewCenterPosition,
} from '../../../helpers/imageCutterGrid';
import {
	CUTTER_IMAGE_ACCEPT,
	cutterMimeType,
	loadCutterPdfPreview,
	loadCutterSource,
} from '../../../helpers/imageCutterSource';
import { clampCutterPage } from '../../../cards/imageCutterDefaults';
import { importCardFronts } from '../../../helpers/importCardImages';
import { arrayBufferBytes } from '../../../helpers/arrayBufferBytes';
import { zipStore } from '../../../helpers/projectZip';
import { useCardsDeckAtom } from '../../../store/atoms/cardsDeckAtom';
import { useImageCutterAtom } from '../../../store/atoms/imageCutterAtom';
import { useI18n } from '../../../i18n/useI18n';
import { accents } from '../../../theme/accents';

const parseMmField = (raw: string, fallback: number): number => {
	if (raw.trim() === '') return fallback;
	const value = Number(raw);
	return Number.isFinite(value) ? value : fallback;
};

const positiveMm = (value: number, fallback: number): number =>
	value > 0 ? value : fallback;

const nonNegativeMm = (value: number, fallback: number): number =>
	value >= 0 ? value : fallback;

const downloadBytes = (bytes: Uint8Array, fileName: string, type: string) => {
	const blob = new Blob([arrayBufferBytes(bytes)], { type });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = fileName;
	anchor.click();
	URL.revokeObjectURL(url);
};

const CardImageCutterPanel = () => {
	const { t } = useI18n();
	const [session, setSession] = useImageCutterAtom();
	const [deck, setDeck] = useCardsDeckAtom();
	const fileInputRef = useRef<HTMLInputElement>(null);
	const viewRef = useRef<ImageCutterViewState>({
		zoom: 1,
		pan: { x: 0, y: 0 },
		fitScale: 1,
		viewport: { width: 0, height: 0 },
	});
	const [error, setError] = useState<string | null>(null);
	const [notice, setNotice] = useState<string | null>(null);
	const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
	const [destinationOpen, setDestinationOpen] = useState(false);
	const [drafts, setDrafts] = useState<Record<string, string>>({});

	const { source, settings, lines, cells, pieces } = session;
	const canCut = Boolean(source) && cells.length > 0;

	const fieldValue = (key: string, fallback: number): string =>
		drafts[key] ?? String(fallback);

	const applySettings = (next: CutterSettings) => {
		const grid = source ? buildRegularGrid(source, next) : { cells: [], lines: [] };
		setSession({
			...session,
			settings: next,
			cells: grid.cells,
			lines: grid.lines,
			pieces: [],
		});
		setSelectedLineId(null);
		setDestinationOpen(false);
	};

	const commitNumber = (
		key: keyof CutterSettings,
		raw: string,
		current: number,
		kind: 'positive' | 'nonNegative'
	) => {
		const parsed = parseMmField(raw, current);
		const nextValue =
			kind === 'positive' ? positiveMm(parsed, current) : nonNegativeMm(parsed, current);
		setDrafts((prev) => {
			const copy = { ...prev };
			delete copy[key];
			return copy;
		});
		if (nextValue === current && !(settings.marginsLocked && key.startsWith('margin'))) {
			return;
		}
		if (key.startsWith('margin') && settings.marginsLocked) {
			applySettings({
				...settings,
				marginTopMm: nextValue,
				marginRightMm: nextValue,
				marginBottomMm: nextValue,
				marginLeftMm: nextValue,
			});
			return;
		}
		applySettings({ ...settings, [key]: nextValue });
	};

	const applyPdfPages = async (
		previewPage: number,
		cutFrom: number,
		cutTo: number
	) => {
		if (!source || source.mimeType !== 'application/pdf') return;
		const nextPage = clampCutterPage(previewPage, source.pageCount);
		const nextFrom = clampCutterPage(Math.min(cutFrom, cutTo), source.pageCount);
		const nextTo = clampCutterPage(Math.max(cutFrom, cutTo), source.pageCount);
		if (
			nextPage === source.previewPage &&
			nextFrom === source.cutFrom &&
			nextTo === source.cutTo
		) {
			return;
		}
		try {
			if (nextPage === source.previewPage) {
				setSession({
					...session,
					source: { ...source, cutFrom: nextFrom, cutTo: nextTo },
					pieces: [],
				});
				setDestinationOpen(false);
				return;
			}
			const nextSource = await loadCutterPdfPreview(
				source.file,
				nextPage,
				nextFrom,
				nextTo
			);
			URL.revokeObjectURL(source.url);
			const sameSize =
				nextSource.pixelWidth === source.pixelWidth &&
				nextSource.pixelHeight === source.pixelHeight;
			const grid = sameSize
				? { cells, lines }
				: buildRegularGrid(nextSource, settings);
			setSession({
				...session,
				source: nextSource,
				cells: grid.cells,
				lines: grid.lines,
				pieces: [],
			});
			if (!sameSize) setSelectedLineId(null);
			setError(null);
			setDestinationOpen(false);
		} catch {
			setError(t('imageCutterLoadFailed'));
		}
	};

	const commitPage = (
		key: 'previewPage' | 'cutFrom' | 'cutTo',
		raw: string,
		current: number
	) => {
		if (!source) return;
		const parsed = parseMmField(raw, current);
		const nextValue = parsed > 0 ? Math.round(parsed) : current;
		setDrafts((prev) => {
			const copy = { ...prev };
			delete copy[key];
			return copy;
		});
		const previewPage = key === 'previewPage' ? nextValue : source.previewPage;
		const cutFrom = key === 'cutFrom' ? nextValue : source.cutFrom;
		const cutTo = key === 'cutTo' ? nextValue : source.cutTo;
		void applyPdfPages(previewPage, cutFrom, cutTo);
	};

	const loadFile = async (file: File | undefined) => {
		if (!file) return;
		if (!cutterMimeType(file)) {
			setError(t('imageCutterAcceptOnly'));
			return;
		}
		try {
			const nextSource = await loadCutterSource(file);
			if (source?.url) URL.revokeObjectURL(source.url);
			const grid = buildRegularGrid(nextSource, settings);
			setSession({
				...session,
				source: nextSource,
				cells: grid.cells,
				lines: grid.lines,
				pieces: [],
			});
			setError(null);
			setNotice(null);
			setSelectedLineId(null);
			setDestinationOpen(false);
		} catch {
			setError(t('imageCutterLoadFailed'));
		}
	};

	const toggleLock = () => {
		if (settings.marginsLocked) {
			applySettings({ ...settings, marginsLocked: false });
			return;
		}
		const top = settings.marginTopMm;
		applySettings({
			...settings,
			marginsLocked: true,
			marginTopMm: top,
			marginRightMm: top,
			marginBottomMm: top,
			marginLeftMm: top,
		});
	};

	const addLine = (orientation: 'horizontal' | 'vertical') => {
		if (!source) return;
		const view = viewRef.current;
		const position = viewCenterPosition(
			orientation,
			source,
			view.viewport,
			view.zoom,
			view.pan,
			view.fitScale
		);
		const grid = addCutLine(cells, lines, orientation, position, source);
		setSession({ ...session, cells: grid.cells, lines: grid.lines, pieces: [] });
	};

	const cutImage = async () => {
		if (!source || cells.length === 0) return;
		try {
			const nextPieces = await cropCutterPieces(source, cells, settings);
			setSession({ ...session, pieces: nextPieces });
			setDestinationOpen(true);
			setNotice(t('cutterCutDone', { count: nextPieces.length }));
			setError(null);
		} catch {
			setError(t('imageCutterLoadFailed'));
		}
	};

	const downloadZip = async () => {
		const entries = await Promise.all(
			pieces.map(async (piece) => ({
				name: piece.fileName,
				data: new Uint8Array(await piece.file.arrayBuffer()),
			}))
		);
		downloadBytes(zipStore(entries), 'image-cutter.zip', 'application/zip');
	};

	const applyDestination = async (choice: 'zip' | 'deck' | 'both') => {
		if (pieces.length === 0) return;
		if (choice === 'zip' || choice === 'both') await downloadZip();
		if (choice === 'deck' || choice === 'both') {
			setDeck(importCardFronts(deck, pieces.map((piece) => piece.file)));
		}
		const messages = [];
		if (choice === 'zip' || choice === 'both') messages.push(t('cutterZipDownloaded'));
		if (choice === 'deck' || choice === 'both') {
			messages.push(t('cutterAddedToDeck', { count: pieces.length }));
		}
		setNotice(messages.join(' '));
		setDestinationOpen(false);
	};

	const numberField = (
		key: keyof CutterSettings,
		label: string,
		help: string,
		value: number,
		kind: 'positive' | 'nonNegative'
	) => (
		<FieldWithHelp label={label} help={help}>
			<TextField
				size="small"
				type="number"
				label={label}
				value={fieldValue(key, value)}
				onChange={(event) =>
					setDrafts((prev) => ({ ...prev, [key]: event.target.value }))
				}
				onBlur={(event) => commitNumber(key, event.target.value, value, kind)}
				onKeyDown={(event) => {
					if (event.key === 'Enter') (event.target as HTMLInputElement).blur();
				}}
				inputProps={{ step: 0.1, min: kind === 'positive' ? 0.1 : 0 }}
				fullWidth
			/>
		</FieldWithHelp>
	);

	const pageField = (
		key: 'previewPage' | 'cutFrom' | 'cutTo',
		label: string,
		help: string,
		value: number
	) => (
		<FieldWithHelp label={label} help={help}>
			<TextField
				size="small"
				type="number"
				label={label}
				value={fieldValue(key, value)}
				onChange={(event) =>
					setDrafts((prev) => ({ ...prev, [key]: event.target.value }))
				}
				onBlur={(event) => commitPage(key, event.target.value, value)}
				onKeyDown={(event) => {
					if (event.key === 'Enter') (event.target as HTMLInputElement).blur();
				}}
				inputProps={{
					step: 1,
					min: 1,
					max: source?.pageCount ?? 1,
				}}
				fullWidth
			/>
		</FieldWithHelp>
	);

	const status = useMemo(() => {
		if (!source) return t('imageCutterNeedImage');
		if (cells.length === 0) return t('cutterEmptyGrid');
		return null;
	}, [cells.length, source, t]);

	return (
		<Box
			sx={{
				display: 'flex',
				flexDirection: { xs: 'column', md: 'row' },
				gap: 2,
				minHeight: { md: 520 },
			}}
		>
			<Stack spacing={1} sx={{ width: { xs: '100%', md: 268 }, flexShrink: 0 }}>
				<input
					ref={fileInputRef}
					type="file"
					accept={CUTTER_IMAGE_ACCEPT}
					hidden
					onChange={(event) => {
						const file = event.target.files?.[0];
						event.target.value = '';
						void loadFile(file);
					}}
				/>
				<Stack direction="row" spacing={0.75} alignItems="center">
					<HelpLabel label={t('imageCutterSource')} help={t('imageCutterSourceHelp')} />
					<Button
						size="small"
						variant="outlined"
						onClick={() => fileInputRef.current?.click()}
						sx={{ ml: 'auto', flexShrink: 0 }}
					>
						{source ? t('imageCutterReplaceImage') : t('imageCutterChooseImage')}
					</Button>
				</Stack>
				{source && (
					<Typography variant="caption" color="text.secondary" noWrap title={source.fileName}>
						{source.fileName} · {source.pixelWidth}×{source.pixelHeight} · {Math.round(source.dpi)} DPI
						{source.mimeType === 'application/pdf'
							? ` · ${t(source.pageCount === 1 ? 'pageCount' : 'pageCountPlural', { count: source.pageCount })}`
							: ''}
					</Typography>
				)}
				{source?.mimeType === 'application/pdf' && (
					<>
						<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
							{t('cutterPdfPages')}
						</Typography>
						{pageField(
							'previewPage',
							t('cutterPreviewPage'),
							t('cutterPreviewPageHelp'),
							source.previewPage
						)}
						<Stack direction="row" spacing={0.75}>
							{pageField(
								'cutFrom',
								t('cutterCutFrom'),
								t('cutterCutFromHelp'),
								source.cutFrom
							)}
							{pageField(
								'cutTo',
								t('cutterCutTo'),
								t('cutterCutToHelp'),
								source.cutTo
							)}
						</Stack>
					</>
				)}
				<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
					{t('cutterCellSize')}
				</Typography>
				<Stack direction="row" spacing={0.75}>
					{numberField(
						'cellWidthMm',
						t('cellWidthMm'),
						t('cellWidthMmHelp'),
						settings.cellWidthMm,
						'positive'
					)}
					{numberField(
						'cellHeightMm',
						t('cellHeightMm'),
						t('cellHeightMmHelp'),
						settings.cellHeightMm,
						'positive'
					)}
				</Stack>
				<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
					{t('cutterGaps')}
				</Typography>
				<Stack direction="row" spacing={0.75}>
					{numberField(
						'gapXMm',
						t('cutterGapXMm'),
						t('cutterGapXMmHelp'),
						settings.gapXMm,
						'nonNegative'
					)}
					{numberField(
						'gapYMm',
						t('cutterGapYMm'),
						t('cutterGapYMmHelp'),
						settings.gapYMm,
						'nonNegative'
					)}
				</Stack>
				<Stack direction="row" spacing={0.25} alignItems="center">
					<Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
						{t('cutterMargins')}
					</Typography>
					<Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center' }}>
						<IconButton
							size="small"
							aria-label={t('cutterMarginLock')}
							onClick={toggleLock}
							color={settings.marginsLocked ? 'primary' : 'default'}
						>
							{settings.marginsLocked ? (
								<LockOutlinedIcon fontSize="small" />
							) : (
								<LockOpenOutlinedIcon fontSize="small" />
							)}
						</IconButton>
						<OptionHelp text={t('cutterMarginLockHelp')} label={t('cutterMarginLock')} />
					</Box>
				</Stack>
				<Stack direction="row" spacing={0.75}>
					{numberField(
						'marginTopMm',
						t('cutterMarginTopMm'),
						t('cutterMarginHelp'),
						settings.marginTopMm,
						'nonNegative'
					)}
					{numberField(
						'marginRightMm',
						t('cutterMarginRightMm'),
						t('cutterMarginHelp'),
						settings.marginRightMm,
						'nonNegative'
					)}
				</Stack>
				<Stack direction="row" spacing={0.75}>
					{numberField(
						'marginBottomMm',
						t('cutterMarginBottomMm'),
						t('cutterMarginHelp'),
						settings.marginBottomMm,
						'nonNegative'
					)}
					{numberField(
						'marginLeftMm',
						t('cutterMarginLeftMm'),
						t('cutterMarginHelp'),
						settings.marginLeftMm,
						'nonNegative'
					)}
				</Stack>
				<Stack direction="row" spacing={0.5}>
					<Button size="small" onClick={() => addLine('horizontal')} disabled={!source}>
						{t('cutterAddHorizontal')}
					</Button>
					<Button size="small" onClick={() => addLine('vertical')} disabled={!source}>
						{t('cutterAddVertical')}
					</Button>
					<Button
						size="small"
						onClick={() => {
							if (!source || !selectedLineId) return;
							const grid = deleteCutLine(cells, lines, selectedLineId, source, settings);
							setSession({ ...session, cells: grid.cells, lines: grid.lines, pieces: [] });
							setSelectedLineId(null);
						}}
						disabled={!selectedLineId}
					>
						{t('cutterDeleteLine')}
					</Button>
					<Button
						size="small"
						variant="contained"
						onClick={() => void cutImage()}
						disabled={!canCut}
						sx={{ ml: 'auto' }}
					>
						{t('cutterCut')}
					</Button>
				</Stack>
				{pieces.length > 0 && !destinationOpen && (
					<Button size="small" onClick={() => setDestinationOpen(true)}>
						{t('cutterChooseAgain')}
					</Button>
				)}
				{status && source && <Alert severity="info" sx={{ py: 0 }}>{status}</Alert>}
				{error && <Alert severity="error" sx={{ py: 0 }}>{error}</Alert>}
				{notice && <Alert severity="success" sx={{ py: 0 }}>{notice}</Alert>}
			</Stack>
			<ImageCutterPreview
				source={source}
				lines={lines}
				selectedLineId={selectedLineId}
				onSelectLine={setSelectedLineId}
				onMoveLine={(id, positionPx) => {
					setSession((prev) => {
						if (!prev.source) return prev;
						const grid = moveCutLine(prev.cells, prev.lines, id, positionPx, prev.source);
						return { ...prev, cells: grid.cells, lines: grid.lines, pieces: [] };
					});
				}}
				onViewChange={(view) => {
					viewRef.current = view;
				}}
			/>
			<AppDialog
				open={destinationOpen}
				onClose={() => setDestinationOpen(false)}
				maxWidth="xs"
				fullWidth
				tone={accents.marker}
			>
				<DialogTitle>{t('cutterDestinationTitle')}</DialogTitle>
				<DialogContent>
					<Typography variant="body2">{t('cutterDestinationHelp')}</Typography>
				</DialogContent>
				<DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
					<Button onClick={() => setDestinationOpen(false)}>{t('close')}</Button>
					<Button onClick={() => void applyDestination('zip')}>{t('cutterZipOnly')}</Button>
					<Button onClick={() => void applyDestination('deck')}>{t('cutterDeckOnly')}</Button>
					<Button variant="contained" onClick={() => void applyDestination('both')}>
						{t('cutterBoth')}
					</Button>
				</DialogActions>
			</AppDialog>
		</Box>
	);
};

export default CardImageCutterPanel;
