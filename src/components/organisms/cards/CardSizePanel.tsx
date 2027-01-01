import {
	Alert,
	Box,
	Button,
	FormControlLabel,
	IconButton,
	MenuItem,
	Stack,
	Switch,
	TextField,
	Typography,
} from '@mui/material';
import StraightenOutlinedIcon from '@mui/icons-material/StraightenOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import { useEffect, useMemo, useState } from 'react';
import FieldWithHelp from '../../atoms/FieldWithHelp';
import OptionHelp from '../../atoms/OptionHelp';
import CardsPanelSection from './CardsPanelSection';
import CardGridExample from '../../molecules/CardGridExample';
import { accents } from '../../../theme/accents';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import { useCardsAdvancedSlotsAtom } from '../../../store/atoms/cardsAdvancedSlotsAtom';
import { usePageSizeAtom } from '../../../store/atoms/preferencesAtom';
import {
	createCardId,
	DEFAULT_CARDS_LAYOUT,
	EURO_HEIGHT_MM,
	EURO_WIDTH_MM,
	POKER_HEIGHT_MM,
	POKER_WIDTH_MM,
} from '../../../cards/defaults';
import type { CardImageFit, CardSizePreset, LayoutMode } from '../../../cards/types';
import { normalizeCardImageFit } from '../../../helpers/composeCardsSheets';
import {
	CARD_SIZE_PRESETS,
	clampCardHeightMm,
	clampCardWidthMm,
	clampGridCount,
	finiteOr,
	nonNegativeMm,
	sizeForPreset,
} from '../../../helpers/cardSizes';
import { computeCardGrid } from '../../../helpers/computeCardGrid';
import {
	computeCardsLayout,
	resolveGutterfoldRows,
	sanitizeAdvancedSlot,
	setCardsAdvancedSlotsCache,
	resolvedSlotSize,
	resolvedGridCounts,
	type CardsAdvancedSlot,
} from '../../../helpers/computeCardsLayout';
import { useI18n } from '../../../i18n/useI18n';
import type { MessageKey } from '../../../i18n/messages';
import { QUARTER_TURNS, normalizeQuarterTurn, type QuarterTurn } from '../../../helpers/quarterTurn';

const parseMmField = (raw: string, fallback: number): number => {
	if (raw.trim() === '') return fallback;
	const n = Number(raw);
	return Number.isFinite(n) ? n : fallback;
};

const clampGapMm = (value: number, fallback: number): number =>
	nonNegativeMm(value, finiteOr(fallback, 0));

const gapFieldProps = {
	step: 0.1,
	min: 0,
	onKeyDown: (e: { key: string; target: EventTarget }) => {
		if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
	},
};

const LAYOUT_MODES: { value: LayoutMode; labelKey: MessageKey; helpKey: MessageKey }[] = [
	{ value: 'grid', labelKey: 'layoutGrid', helpKey: 'layoutGridHelp' },
	{ value: 'gutterfold', labelKey: 'layoutGutterfold', helpKey: 'layoutGutterfoldHelp' },
	{ value: 'stacked', labelKey: 'layoutStacked', helpKey: 'layoutStackedHelp' },
	{ value: 'advanced', labelKey: 'layoutAdvanced', helpKey: 'layoutAdvancedHelp' },
];

const mmFieldProps = {
	step: 0.1,
	onKeyDown: (e: { key: string; target: EventTarget }) => {
		if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
	},
};

const slotSizeKey = (slot: { widthMm: number; heightMm: number }): string =>
	`${slot.widthMm}x${slot.heightMm}`;

const IMAGE_FIT_OPTIONS: {
	value: CardImageFit;
	labelKey: MessageKey;
	helpKey: MessageKey;
}[] = [
	{ value: 'stretch', labelKey: 'stretch', helpKey: 'stretchHelp' },
	{ value: 'crop', labelKey: 'crop', helpKey: 'cropHelp' },
	{ value: 'fit', labelKey: 'fit', helpKey: 'fitHelp' },
];

const CARD_ROTATION_OPTIONS: Record<QuarterTurn, MessageKey> = {
	0: 'cardRotation0',
	90: 'cardRotation90',
	180: 'cardRotation180',
	270: 'cardRotation270',
};

const CardSizePanel = ({ embedded = false }: { embedded?: boolean }) => {
	const { t } = useI18n();
	const [layout, setLayout] = useCardsLayoutAtom();
	const [slots, setSlots] = useCardsAdvancedSlotsAtom();
	const [pageSize] = usePageSizeAtom();
	const [slotDrafts, setSlotDrafts] = useState<Record<string, string>>({});
	const [widthDraft, setWidthDraft] = useState(String(layout.cardWidthMm));
	const [heightDraft, setHeightDraft] = useState(String(layout.cardHeightMm));
	const [rowsDraft, setRowsDraft] = useState(String(layout.rows));
	const [colsDraft, setColsDraft] = useState(String(layout.cols));
	const [gapXDraft, setGapXDraft] = useState(
		String(clampGapMm(layout.gapXMm, DEFAULT_CARDS_LAYOUT.gapXMm))
	);
	const [gapYDraft, setGapYDraft] = useState(
		String(clampGapMm(layout.gapYMm, DEFAULT_CARDS_LAYOUT.gapYMm))
	);

	useEffect(() => {
		setWidthDraft(String(layout.cardWidthMm));
	}, [layout.cardWidthMm]);

	useEffect(() => {
		setHeightDraft(String(layout.cardHeightMm));
	}, [layout.cardHeightMm]);

	useEffect(() => {
		setRowsDraft(String(layout.rows));
	}, [layout.rows]);

	useEffect(() => {
		setColsDraft(String(layout.cols));
	}, [layout.cols]);

	useEffect(() => {
		setGapXDraft(String(clampGapMm(layout.gapXMm, DEFAULT_CARDS_LAYOUT.gapXMm)));
	}, [layout.gapXMm]);

	useEffect(() => {
		setGapYDraft(String(clampGapMm(layout.gapYMm, DEFAULT_CARDS_LAYOUT.gapYMm)));
	}, [layout.gapYMm]);

	useEffect(() => {
		setCardsAdvancedSlotsCache(slots);
	}, [slots]);

	const page = useMemo(
		() => computeCardsLayout(layout, slots, pageSize),
		[layout, slots, pageSize]
	);
	const gutterfold = useMemo(
		() => resolveGutterfoldRows(layout, pageSize),
		[layout, pageSize]
	);
	const distinctSizes = new Set(slots.map(slotSizeKey)).size;
	const usesGridControls =
		layout.layoutMode === 'grid' || layout.layoutMode === 'gutterfold';

	useEffect(() => {
		if (!layout.autoGrid) return;

		const size = sizeForPreset(
			layout.sizePreset,
			layout.cardWidthMm,
			layout.cardHeightMm
		);
		const turn = normalizeQuarterTurn(layout.cardRotation);
		const slotWidthMm = turn === 90 || turn === 270 ? size.heightMm : size.widthMm;
		const slotHeightMm = turn === 90 || turn === 270 ? size.widthMm : size.heightMm;
		const grid = computeCardGrid({
			cardWidthMm: slotWidthMm,
			cardHeightMm: slotHeightMm,
			bleedMm: layout.bleedMm,
			marginMm: layout.marginMm,
			gapXMm: layout.gapXMm,
			gapYMm: layout.gapYMm,
			pageSize,
		});

		if (
			grid.rows === layout.rows &&
			grid.cols === layout.cols &&
			size.widthMm === layout.cardWidthMm &&
			size.heightMm === layout.cardHeightMm
		) {
			return;
		}

		setLayout((prev) => {
			if (!prev.autoGrid) return prev;
			const nextSize = sizeForPreset(
				prev.sizePreset,
				prev.cardWidthMm,
				prev.cardHeightMm
			);
			const nextGrid = computeCardGrid({
				cardWidthMm: resolvedSlotSize(prev).widthMm,
				cardHeightMm: resolvedSlotSize(prev).heightMm,
				bleedMm: prev.bleedMm,
				marginMm: prev.marginMm,
				gapXMm: prev.gapXMm,
				gapYMm: prev.gapYMm,
				pageSize,
			});
			return {
				...prev,
				cardWidthMm: nextSize.widthMm,
				cardHeightMm: nextSize.heightMm,
				rows: nextGrid.rows,
				cols: nextGrid.cols,
			};
		});
	}, [
		layout.autoGrid,
		layout.sizePreset,
		layout.cardWidthMm,
		layout.cardHeightMm,
		layout.cardRotation,
		layout.bleedMm,
		layout.marginMm,
		layout.gapXMm,
		layout.gapYMm,
		layout.rows,
		layout.cols,
		pageSize,
		setLayout,
	]);

	const applySize = (preset: CardSizePreset, widthMm: number, heightMm: number) => {
		const size = sizeForPreset(preset, widthMm, heightMm);
		setLayout((prev) => {
			const next = {
				...prev,
				sizePreset: preset,
				cardWidthMm: size.widthMm,
				cardHeightMm: size.heightMm,
			};
			if (!prev.autoGrid) return next;
			const slot = resolvedSlotSize(next);
			const grid = computeCardGrid({
				cardWidthMm: slot.widthMm,
				cardHeightMm: slot.heightMm,
				bleedMm: prev.bleedMm,
				marginMm: prev.marginMm,
				gapXMm: prev.gapXMm,
				gapYMm: prev.gapYMm,
				pageSize,
			});
			return { ...next, rows: grid.rows, cols: grid.cols };
		});
	};

	const applyGap = (key: 'gapXMm' | 'gapYMm', value: number) => {
		setLayout((prev) => {
			const next = { ...prev, [key]: value };
			if (!prev.autoGrid) return next;
			const grid = computeCardGrid({
				cardWidthMm: resolvedSlotSize(prev).widthMm,
				cardHeightMm: resolvedSlotSize(prev).heightMm,
				bleedMm: prev.bleedMm,
				marginMm: prev.marginMm,
				gapXMm: next.gapXMm,
				gapYMm: next.gapYMm,
				pageSize,
			});
			return { ...next, rows: grid.rows, cols: grid.cols };
		});
	};

	const handlePreset = (preset: CardSizePreset) => {
		if (preset === 'custom') {
			applySize('custom', layout.cardWidthMm, layout.cardHeightMm);
			return;
		}
		const size = CARD_SIZE_PRESETS[preset];
		applySize(preset, size.widthMm, size.heightMm);
	};

	const handleImageFit = (imageFit: CardImageFit) => {
		setLayout((prev) => ({ ...prev, imageFit }));
	};

	const handleCardRotation = (value: number) => {
		setLayout((prev) => {
			const next = { ...prev, cardRotation: normalizeQuarterTurn(value) };
			if (!prev.autoGrid) return next;
			const grid = resolvedGridCounts(next, pageSize);
			return { ...next, rows: grid.rows, cols: grid.cols };
		});
	};

	const handleMode = (mode: LayoutMode) => {
		setLayout((prev) => ({ ...prev, layoutMode: mode }));
	};

	const slotDraftKey = (id: string, field: keyof CardsAdvancedSlot) =>
		`${id}:${field}`;

	const slotDraftValue = (
		slot: CardsAdvancedSlot,
		field: 'xMm' | 'yMm' | 'widthMm' | 'heightMm'
	) => slotDrafts[slotDraftKey(slot.id, field)] ?? String(slot[field]);

	const setSlotDraft = (
		id: string,
		field: 'xMm' | 'yMm' | 'widthMm' | 'heightMm',
		value: string
	) => {
		setSlotDrafts((prev) => ({ ...prev, [slotDraftKey(id, field)]: value }));
	};

	const commitSlotField = (
		slot: CardsAdvancedSlot,
		field: 'xMm' | 'yMm' | 'widthMm' | 'heightMm'
	) => {
		const nextValue = parseMmField(slotDraftValue(slot, field), slot[field]);
		const nextSlot = sanitizeAdvancedSlot(
			{ ...slot, [field]: nextValue },
			slot
		);
		setSlots((prev) =>
			prev.map((item) => (item.id === slot.id ? { ...item, ...nextSlot } : item))
		);
		setSlotDrafts((prev) => {
			const next = { ...prev };
			delete next[slotDraftKey(slot.id, field)];
			return next;
		});
	};

	const handleAddSlot = () => {
		setSlots((prev) => {
			const useEuro = prev.length % 2 === 1;
			const widthMm = useEuro ? EURO_WIDTH_MM : POKER_WIDTH_MM;
			const heightMm = useEuro ? EURO_HEIGHT_MM : POKER_HEIGHT_MM;
			const last = prev[prev.length - 1];
			const xMm = last ? last.xMm : 18;
			const yMm = last ? last.yMm + last.heightMm + 8 : 24;
			return [
				...prev,
				{
					id: createCardId(),
					xMm,
					yMm,
					widthMm,
					heightMm,
				},
			];
		});
	};

	const handleRemoveSlot = (id: string) => {
		setSlots((prev) => prev.filter((slot) => slot.id !== id));
	};

	const commitWidth = () => {
		const next = clampCardWidthMm(
			parseMmField(widthDraft, layout.cardWidthMm),
			layout.cardWidthMm
		);
		setWidthDraft(String(next));
		applySize('custom', next, layout.cardHeightMm);
	};

	const commitHeight = () => {
		const next = clampCardHeightMm(
			parseMmField(heightDraft, layout.cardHeightMm),
			layout.cardHeightMm
		);
		setHeightDraft(String(next));
		applySize('custom', layout.cardWidthMm, next);
	};

	const commitRows = () => {
		const next = clampGridCount(
			parseMmField(rowsDraft, layout.rows),
			layout.rows
		);
		setRowsDraft(String(next));
		setLayout((prev) => ({ ...prev, rows: next, autoGrid: false }));
	};

	const commitCols = () => {
		const next = clampGridCount(
			parseMmField(colsDraft, layout.cols),
			layout.cols
		);
		setColsDraft(String(next));
		setLayout((prev) => ({ ...prev, cols: next, autoGrid: false }));
	};

	const commitGapX = () => {
		const fallback = clampGapMm(layout.gapXMm, DEFAULT_CARDS_LAYOUT.gapXMm);
		const next = clampGapMm(parseMmField(gapXDraft, fallback), fallback);
		setGapXDraft(String(next));
		applyGap('gapXMm', next);
	};

	const commitGapY = () => {
		const fallback = clampGapMm(layout.gapYMm, DEFAULT_CARDS_LAYOUT.gapYMm);
		const next = clampGapMm(parseMmField(gapYDraft, fallback), fallback);
		setGapYDraft(String(next));
		applyGap('gapYMm', next);
	};

	const handleAutoGrid = (checked: boolean) => {
		setLayout((prev) => {
			if (!checked) return { ...prev, autoGrid: false };
			const size = sizeForPreset(
				prev.sizePreset,
				prev.cardWidthMm,
				prev.cardHeightMm
			);
			const next = {
				...prev,
				cardWidthMm: size.widthMm,
				cardHeightMm: size.heightMm,
			};
			const slot = resolvedSlotSize(next);
			const grid = computeCardGrid({
				cardWidthMm: slot.widthMm,
				cardHeightMm: slot.heightMm,
				bleedMm: prev.bleedMm,
				marginMm: prev.marginMm,
				gapXMm: prev.gapXMm,
				gapYMm: prev.gapYMm,
				pageSize,
			});
			return {
				...next,
				autoGrid: true,
				rows: grid.rows,
				cols: grid.cols,
			};
		});
	};

	const isCustom = layout.sizePreset === 'custom';
	const presetSize =
		layout.sizePreset === 'poker' || layout.sizePreset === 'euro'
			? CARD_SIZE_PRESETS[layout.sizePreset]
			: null;

	return (
		<CardsPanelSection
			tone={accents.main}
			icon={<StraightenOutlinedIcon fontSize="small" />}
			title={t('sizeAndLayout')}
			embedded={embedded}
		>
			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: '1fr', md: 'minmax(340px, 420px) minmax(0, 1fr)' },
					gap: { xs: 2, md: 3 },
					alignItems: 'stretch',
					minHeight: { md: 520 },
				}}
			>
				<Stack spacing={1.5} sx={{ minWidth: 0 }}>
					<FieldWithHelp
						label={t('mode')}
						help={t('modeHelp')}
					>
						<TextField
							select
							label={t('mode')}
							size="small"
							fullWidth
							value={layout.layoutMode}
							onChange={(e) => handleMode(e.target.value as LayoutMode)}
							SelectProps={{
								renderValue: (value) => {
									const mode = LAYOUT_MODES.find((item) => item.value === value);
									return mode ? t(mode.labelKey) : String(value);
								},
							}}
						>
							{LAYOUT_MODES.map((mode) => (
								<MenuItem key={mode.value} value={mode.value}>
									<Box
										sx={{
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'space-between',
											width: '100%',
											gap: 1,
										}}
									>
										{t(mode.labelKey)}
										<OptionHelp text={t(mode.helpKey)} label={t(mode.labelKey)} />
									</Box>
								</MenuItem>
							))}
						</TextField>
					</FieldWithHelp>

					{layout.layoutMode === 'gutterfold' && (
						<Typography variant="body2" color="text.secondary">
							{t('gutterfoldEvenRows')}
						</Typography>
					)}

					{layout.layoutMode === 'gutterfold' && gutterfold.adjusted && (
						<Alert severity="warning" sx={{ py: 0.25 }}>
							{gutterfold.fits
								? t('gutterfoldRowsAdjusted', {
										from: gutterfold.requestedRows,
										to: gutterfold.rows,
									})
								: t('gutterfoldNoSlots')}
						</Alert>
					)}

					{layout.layoutMode === 'gutterfold' &&
						!gutterfold.adjusted &&
						!gutterfold.fits && (
							<Alert severity="warning" sx={{ py: 0.25 }}>
								{t('gutterfoldTwoRowsNoFit')}
							</Alert>
						)}

					<Typography variant="body2" color="text.secondary">
						{t(
							page.slots.length === 1 ? 'slotsOnFirstPage' : 'slotsOnFirstPagePlural',
							{ count: page.slots.length }
						)}
					</Typography>

					<FieldWithHelp
						label={t('preset')}
						help={t('presetHelp')}
					>
						<TextField
							select
							label={t('preset')}
							size="small"
							fullWidth
							value={layout.sizePreset}
							onChange={(e) => handlePreset(e.target.value as CardSizePreset)}
							SelectProps={{
								renderValue: (value) => {
									if (value === 'poker') {
										return `${t('poker')} (${CARD_SIZE_PRESETS.poker.widthMm} × ${CARD_SIZE_PRESETS.poker.heightMm} mm)`;
									}
									if (value === 'euro') {
										return `${t('euro')} (${CARD_SIZE_PRESETS.euro.widthMm} × ${CARD_SIZE_PRESETS.euro.heightMm} mm)`;
									}
									return t('custom');
								},
							}}
						>
							<MenuItem value="poker">
								<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 1 }}>
									{t('poker')} ({CARD_SIZE_PRESETS.poker.widthMm} × {CARD_SIZE_PRESETS.poker.heightMm} mm)
									<OptionHelp
										label={t('poker')}
										text={t('pokerHelp')}
									/>
								</Box>
							</MenuItem>
							<MenuItem value="euro">
								<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 1 }}>
									{t('euro')} ({CARD_SIZE_PRESETS.euro.widthMm} × {CARD_SIZE_PRESETS.euro.heightMm} mm)
									<OptionHelp
										label={t('euro')}
										text={t('euroHelp')}
									/>
								</Box>
							</MenuItem>
							<MenuItem value="custom">
								<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 1 }}>
									{t('custom')}
									<OptionHelp
										label={t('custom')}
										text={t('customHelp')}
									/>
								</Box>
							</MenuItem>
						</TextField>
					</FieldWithHelp>

					{isCustom ? (
						<Stack direction="row" spacing={1.5}>
							<FieldWithHelp
								label={t('widthMm')}
								help={t('cardWidthHelp')}
							>
								<TextField
									label={t('widthMm')}
									type="number"
									size="small"
									fullWidth
									value={widthDraft}
									onChange={(e) => setWidthDraft(e.target.value)}
									onBlur={commitWidth}
									inputProps={{
										step: 0.1,
										min: 10,
										onKeyDown: (e) => {
											if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
										},
									}}
								/>
							</FieldWithHelp>
							<FieldWithHelp
								label={t('heightMm')}
								help={t('cardHeightHelp')}
							>
								<TextField
									label={t('heightMm')}
									type="number"
									size="small"
									fullWidth
									value={heightDraft}
									onChange={(e) => setHeightDraft(e.target.value)}
									onBlur={commitHeight}
									inputProps={{
										step: 0.1,
										min: 10,
										onKeyDown: (e) => {
											if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
										},
									}}
								/>
							</FieldWithHelp>
						</Stack>
					) : (
						<Typography variant="body2" color="text.secondary">
							{finiteOr(presetSize?.widthMm ?? layout.cardWidthMm, layout.cardWidthMm)} ×{' '}
							{finiteOr(presetSize?.heightMm ?? layout.cardHeightMm, layout.cardHeightMm)} mm
						</Typography>
					)}

					<FieldWithHelp
						label={t('cardRotation')}
						help={t('cardRotationHelp')}
					>
						<TextField
							select
							label={t('cardRotation')}
							size="small"
							fullWidth
							value={normalizeQuarterTurn(layout.cardRotation)}
							onChange={(e) => handleCardRotation(normalizeQuarterTurn(Number(e.target.value)))}
						>
							{QUARTER_TURNS.map((turn) => (
								<MenuItem key={turn} value={turn}>
									{t(CARD_ROTATION_OPTIONS[turn])}
								</MenuItem>
							))}
						</TextField>
					</FieldWithHelp>

					<FieldWithHelp
						label={t('imageFit')}
						help={t('imageFitHelp')}
					>
						<TextField
							select
							label={t('imageFit')}
							size="small"
							fullWidth
							value={normalizeCardImageFit(layout.imageFit)}
							onChange={(e) =>
								handleImageFit(normalizeCardImageFit(e.target.value))
							}
							SelectProps={{
								renderValue: (value) => {
									const fit = normalizeCardImageFit(value);
									const option = IMAGE_FIT_OPTIONS.find((item) => item.value === fit);
									return option ? t(option.labelKey) : t('stretch');
								},
							}}
						>
							{IMAGE_FIT_OPTIONS.map((option) => (
								<MenuItem key={option.value} value={option.value}>
									<Box
										sx={{
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'space-between',
											width: '100%',
											gap: 1,
										}}
									>
										{t(option.labelKey)}
										<OptionHelp
											label={t(option.labelKey)}
											text={t(option.helpKey)}
										/>
									</Box>
								</MenuItem>
							))}
						</TextField>
					</FieldWithHelp>

					{usesGridControls && (
						<>
							<Stack direction="row" spacing={1.5}>
								<FieldWithHelp
									label={t('horizontalGap')}
									help={t('horizontalGapHelp')}
								>
									<TextField
										label={t('horizontalGap')}
										type="number"
										size="small"
										fullWidth
										value={gapXDraft}
										onChange={(e) => setGapXDraft(e.target.value)}
										onBlur={commitGapX}
										inputProps={gapFieldProps}
									/>
								</FieldWithHelp>
								<FieldWithHelp
									label={t('verticalGap')}
									help={t('verticalGapHelp')}
								>
									<TextField
										label={t('verticalGap')}
										type="number"
										size="small"
										fullWidth
										value={gapYDraft}
										onChange={(e) => setGapYDraft(e.target.value)}
										onBlur={commitGapY}
										inputProps={gapFieldProps}
									/>
								</FieldWithHelp>
							</Stack>

							<FormControlLabel
								sx={{
									m: 0,
									ml: 0,
									'& .MuiSwitch-root': { ml: 0, mr: 1 },
								}}
								control={
									<Switch
										checked={layout.autoGrid}
										onChange={(_, checked) => handleAutoGrid(checked)}
										inputProps={{ 'aria-label': t('autoRowsCols') }}
										sx={{
											'& .MuiSwitch-switchBase.Mui-checked': { color: accents.main.accent },
											'& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
												bgcolor: accents.main.accent,
											},
										}}
									/>
								}
								label={
									<Box sx={{ display: 'inline-flex', alignItems: 'center' }}>
										{t('autoRowsCols')}
										<OptionHelp
											label={t('autoRowsCols')}
											text={t('autoRowsColsHelp')}
										/>
									</Box>
								}
							/>

							<Stack direction="row" spacing={1.5}>
								<FieldWithHelp
									label={t('rows')}
									help={t('rowsHelp')}
								>
									<TextField
										label={t('rows')}
										type="number"
										size="small"
										fullWidth
										value={rowsDraft}
										onChange={(e) => setRowsDraft(e.target.value)}
										onBlur={commitRows}
										disabled={layout.autoGrid}
										inputProps={{
											step: 1,
											min: 1,
											onKeyDown: (e) => {
												if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
											},
										}}
									/>
								</FieldWithHelp>
								<FieldWithHelp
									label={t('columns')}
									help={t('columnsHelp')}
								>
									<TextField
										label={t('columns')}
										type="number"
										size="small"
										fullWidth
										value={colsDraft}
										onChange={(e) => setColsDraft(e.target.value)}
										onBlur={commitCols}
										disabled={layout.autoGrid}
										inputProps={{
											step: 1,
											min: 1,
											onKeyDown: (e) => {
												if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
											},
										}}
									/>
								</FieldWithHelp>
							</Stack>
						</>
					)}

					{layout.layoutMode === 'advanced' && (
						<Stack spacing={1.25}>
							<Typography
								variant="subtitle2"
								sx={{ fontWeight: 700, color: accents.preview.accent }}
							>
								{t('mixedSizeSlots')}
							</Typography>
							<Typography variant="caption" color="text.secondary">
								{t('mixedSizeSlotsHelp')}
							</Typography>
							{distinctSizes < 2 && (
								<Alert severity="info" sx={{ py: 0.25 }}>
									{t('addSecondSize')}
								</Alert>
							)}

							{slots.map((slot, index) => (
								<Stack
									key={slot.id}
									spacing={1}
									sx={{
										p: 1,
										border: '1px solid',
										borderColor: 'divider',
										borderRadius: 1,
									}}
								>
									<Stack
										direction="row"
										alignItems="center"
										justifyContent="space-between"
									>
										<Typography variant="body2" sx={{ fontWeight: 600 }}>
											{t('slotN', { n: index + 1 })}
										</Typography>
										<IconButton
											size="small"
											aria-label={t('removeSlot', { n: index + 1 })}
											onClick={() => handleRemoveSlot(slot.id)}
										>
											<DeleteOutlinedIcon fontSize="small" />
										</IconButton>
									</Stack>
									<Stack direction="row" spacing={1}>
										<FieldWithHelp
											label={t('width')}
											help={t('slotWidthHelp')}
										>
											<TextField
												label={t('width')}
												type="number"
												size="small"
												fullWidth
												value={slotDraftValue(slot, 'widthMm')}
												onChange={(e) =>
													setSlotDraft(slot.id, 'widthMm', e.target.value)
												}
												onBlur={() => commitSlotField(slot, 'widthMm')}
												inputProps={mmFieldProps}
											/>
										</FieldWithHelp>
										<FieldWithHelp
											label={t('height')}
											help={t('slotHeightHelp')}
										>
											<TextField
												label={t('height')}
												type="number"
												size="small"
												fullWidth
												value={slotDraftValue(slot, 'heightMm')}
												onChange={(e) =>
													setSlotDraft(slot.id, 'heightMm', e.target.value)
												}
												onBlur={() => commitSlotField(slot, 'heightMm')}
												inputProps={mmFieldProps}
											/>
										</FieldWithHelp>
									</Stack>
									<Stack direction="row" spacing={1}>
										<FieldWithHelp
											label={t('xMm')}
											help={t('slotXHelp')}
										>
											<TextField
												label={t('xMm')}
												type="number"
												size="small"
												fullWidth
												value={slotDraftValue(slot, 'xMm')}
												onChange={(e) =>
													setSlotDraft(slot.id, 'xMm', e.target.value)
												}
												onBlur={() => commitSlotField(slot, 'xMm')}
												inputProps={mmFieldProps}
											/>
										</FieldWithHelp>
										<FieldWithHelp
											label={t('yMm')}
											help={t('slotYHelp')}
										>
											<TextField
												label={t('yMm')}
												type="number"
												size="small"
												fullWidth
												value={slotDraftValue(slot, 'yMm')}
												onChange={(e) =>
													setSlotDraft(slot.id, 'yMm', e.target.value)
												}
												onBlur={() => commitSlotField(slot, 'yMm')}
												inputProps={mmFieldProps}
											/>
										</FieldWithHelp>
									</Stack>
								</Stack>
							))}

							<Button
								variant="outlined"
								size="small"
								startIcon={<AddOutlinedIcon />}
								onClick={handleAddSlot}
								sx={{
									alignSelf: 'flex-start',
									borderColor: accents.preview.accent,
									color: accents.preview.accent,
								}}
							>
								{t('addSlot')}
							</Button>
						</Stack>
					)}
				</Stack>

				<Box sx={{ minWidth: 0, minHeight: { xs: 280, md: 520 }, display: 'flex' }}>
					<CardGridExample large />
				</Box>
			</Box>
		</CardsPanelSection>
	);
};

export default CardSizePanel;
