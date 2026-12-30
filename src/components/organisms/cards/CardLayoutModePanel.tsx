import {
	Alert,
	Button,
	IconButton,
	MenuItem,
	Stack,
	TextField,
	Typography,
} from '@mui/material';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import AddOutlinedIcon from '@mui/icons-material/AddOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import { useEffect, useMemo, useState } from 'react';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import { useCardsAdvancedSlotsAtom } from '../../../store/atoms/cardsAdvancedSlotsAtom';
import type { LayoutMode } from '../../../cards/types';
import {
	createCardId,
	EURO_HEIGHT_MM,
	EURO_WIDTH_MM,
	POKER_HEIGHT_MM,
	POKER_WIDTH_MM,
} from '../../../cards/defaults';
import {
	computeCardsLayout,
	resolveGutterfoldRows,
	sanitizeAdvancedSlot,
	setCardsAdvancedSlotsCache,
	type CardsAdvancedSlot,
} from '../../../helpers/computeCardsLayout';

const LAYOUT_MODES: { value: LayoutMode; label: string; help: string }[] = [
	{
		value: 'grid',
		label: 'Grid',
		help: 'Regular rows and columns from the card size, bleed, margin, and gap.',
	},
	{
		value: 'gutterfold',
		label: 'Gutterfold',
		help: 'Fronts on the top half, matching backs mirrored on the bottom half so the sheet can fold.',
	},
	{
		value: 'stacked',
		label: 'Stacked',
		help: 'One card centered on each page. Extra cards continue on later pages.',
	},
	{
		value: 'advanced',
		label: 'Advanced',
		help: 'Mixed-size template. Place each slot with its own width, height, and position.',
	},
];

const parseMmField = (raw: string, fallback: number): number => {
	if (raw.trim() === '') return fallback;
	const n = Number(raw);
	return Number.isFinite(n) ? n : fallback;
};

const mmFieldProps = {
	step: 0.1,
	onKeyDown: (e: { key: string; target: EventTarget }) => {
		if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
	},
};

const slotSizeKey = (slot: { widthMm: number; heightMm: number }): string =>
	`${slot.widthMm}x${slot.heightMm}`;

const CardLayoutModePanel = () => {
	const [layout, setLayout] = useCardsLayoutAtom();
	const [slots, setSlots] = useCardsAdvancedSlotsAtom();
	const [drafts, setDrafts] = useState<Record<string, string>>({});

	useEffect(() => {
		setCardsAdvancedSlotsCache(slots);
	}, [slots]);

	const page = useMemo(
		() => computeCardsLayout(layout, slots),
		[layout, slots]
	);
	const gutterfold = useMemo(() => resolveGutterfoldRows(layout), [layout]);
	const selectedMode =
		LAYOUT_MODES.find((mode) => mode.value === layout.layoutMode) ??
		LAYOUT_MODES[0];
	const distinctSizes = new Set(slots.map(slotSizeKey)).size;

	const handleMode = (mode: LayoutMode) => {
		setLayout((prev) => ({ ...prev, layoutMode: mode }));
	};

	const draftKey = (id: string, field: keyof CardsAdvancedSlot) =>
		`${id}:${field}`;

	const draftValue = (
		slot: CardsAdvancedSlot,
		field: 'xMm' | 'yMm' | 'widthMm' | 'heightMm'
	) => drafts[draftKey(slot.id, field)] ?? String(slot[field]);

	const setDraft = (
		id: string,
		field: 'xMm' | 'yMm' | 'widthMm' | 'heightMm',
		value: string
	) => {
		setDrafts((prev) => ({ ...prev, [draftKey(id, field)]: value }));
	};

	const commitSlotField = (
		slot: CardsAdvancedSlot,
		field: 'xMm' | 'yMm' | 'widthMm' | 'heightMm'
	) => {
		const nextValue = parseMmField(draftValue(slot, field), slot[field]);
		const nextSlot = sanitizeAdvancedSlot(
			{ ...slot, [field]: nextValue },
			slot
		);
		setSlots((prev) =>
			prev.map((item) => (item.id === slot.id ? { ...item, ...nextSlot } : item))
		);
		setDrafts((prev) => {
			const next = { ...prev };
			delete next[draftKey(slot.id, field)];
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

	const slotSummary = `${page.slots.length} slot${
		page.slots.length === 1 ? '' : 's'
	} on the first page.`;

	return (
		<CardsPanelSection
			tone={accents.preview}
			icon={<GridViewOutlinedIcon fontSize="small" />}
			title="Layout"
		>
			<Stack spacing={1.5}>
				<TextField
					select
					label="Mode"
					size="small"
					fullWidth
					value={layout.layoutMode}
					onChange={(e) => handleMode(e.target.value as LayoutMode)}
				>
					{LAYOUT_MODES.map((mode) => (
						<MenuItem key={mode.value} value={mode.value}>
							{mode.label}
						</MenuItem>
					))}
				</TextField>

				<Typography variant="body2" color="text.secondary">
					{selectedMode.help}
				</Typography>

				{layout.layoutMode === 'gutterfold' && (
					<Typography variant="body2" color="text.secondary">
						Gutterfold needs an even number of rows so fronts and backs can
						share the sheet.
					</Typography>
				)}

				{layout.layoutMode === 'gutterfold' && gutterfold.adjusted && (
					<Alert severity="warning" sx={{ py: 0.25 }}>
						{gutterfold.fits
							? `Rows adjusted from ${gutterfold.requestedRows} to ${gutterfold.rows} so the fold has matching halves.`
							: 'Two rows do not fit with the current size and spacing. Gutterfold has no slots until the sheet can hold an even pair of rows.'}
					</Alert>
				)}

				{layout.layoutMode === 'gutterfold' &&
					!gutterfold.adjusted &&
					!gutterfold.fits && (
						<Alert severity="warning" sx={{ py: 0.25 }}>
							Two rows do not fit with the current size and spacing.
						</Alert>
					)}

				<Typography variant="body2" color="text.secondary">
					{slotSummary}
				</Typography>

				{layout.layoutMode === 'advanced' && (
					<Stack spacing={1.25}>
						<Typography
							variant="subtitle2"
							sx={{ fontWeight: 700, color: accents.preview.accent }}
						>
							Mixed-size slots
						</Typography>
						<Typography variant="caption" color="text.secondary">
							Each slot has its own size and position in millimetres from the
							top-left of the A4 page. Use at least two different sizes.
						</Typography>
						{distinctSizes < 2 && (
							<Alert severity="info" sx={{ py: 0.25 }}>
								Add a second size so this template stays mixed-size.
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
										Slot {index + 1}
									</Typography>
									<IconButton
										size="small"
										aria-label={`Remove slot ${index + 1}`}
										onClick={() => handleRemoveSlot(slot.id)}
									>
										<DeleteOutlinedIcon fontSize="small" />
									</IconButton>
								</Stack>
								<Stack direction="row" spacing={1}>
									<TextField
										label="Width"
										type="number"
										size="small"
										fullWidth
										value={draftValue(slot, 'widthMm')}
										onChange={(e) =>
											setDraft(slot.id, 'widthMm', e.target.value)
										}
										onBlur={() => commitSlotField(slot, 'widthMm')}
										inputProps={mmFieldProps}
									/>
									<TextField
										label="Height"
										type="number"
										size="small"
										fullWidth
										value={draftValue(slot, 'heightMm')}
										onChange={(e) =>
											setDraft(slot.id, 'heightMm', e.target.value)
										}
										onBlur={() => commitSlotField(slot, 'heightMm')}
										inputProps={mmFieldProps}
									/>
								</Stack>
								<Stack direction="row" spacing={1}>
									<TextField
										label="X (mm)"
										type="number"
										size="small"
										fullWidth
										value={draftValue(slot, 'xMm')}
										onChange={(e) => setDraft(slot.id, 'xMm', e.target.value)}
										onBlur={() => commitSlotField(slot, 'xMm')}
										inputProps={mmFieldProps}
									/>
									<TextField
										label="Y (mm)"
										type="number"
										size="small"
										fullWidth
										value={draftValue(slot, 'yMm')}
										onChange={(e) => setDraft(slot.id, 'yMm', e.target.value)}
										onBlur={() => commitSlotField(slot, 'yMm')}
										inputProps={mmFieldProps}
									/>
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
							Add slot
						</Button>
					</Stack>
				)}
			</Stack>
		</CardsPanelSection>
	);
};

export default CardLayoutModePanel;
