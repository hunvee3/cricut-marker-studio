import {
	FormControlLabel,
	MenuItem,
	Stack,
	Switch,
	TextField,
	Typography,
} from '@mui/material';
import StraightenOutlinedIcon from '@mui/icons-material/StraightenOutlined';
import { useEffect, useState } from 'react';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import type { CardSizePreset } from '../../../cards/types';
import {
	CARD_SIZE_PRESETS,
	clampCardHeightMm,
	clampCardWidthMm,
	clampGridCount,
	finiteOr,
	sizeForPreset,
} from '../../../helpers/cardSizes';
import { computeCardGrid } from '../../../helpers/computeCardGrid';

const parseMmField = (raw: string, fallback: number): number => {
	if (raw.trim() === '') return fallback;
	const n = Number(raw);
	return Number.isFinite(n) ? n : fallback;
};

const CardSizePanel = () => {
	const [layout, setLayout] = useCardsLayoutAtom();
	const [widthDraft, setWidthDraft] = useState(String(layout.cardWidthMm));
	const [heightDraft, setHeightDraft] = useState(String(layout.cardHeightMm));
	const [rowsDraft, setRowsDraft] = useState(String(layout.rows));
	const [colsDraft, setColsDraft] = useState(String(layout.cols));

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
		if (!layout.autoGrid) return;

		const size = sizeForPreset(
			layout.sizePreset,
			layout.cardWidthMm,
			layout.cardHeightMm
		);
		const grid = computeCardGrid({
			cardWidthMm: size.widthMm,
			cardHeightMm: size.heightMm,
			bleedMm: layout.bleedMm,
			marginMm: layout.marginMm,
			gapMm: layout.gapMm,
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
				cardWidthMm: nextSize.widthMm,
				cardHeightMm: nextSize.heightMm,
				bleedMm: prev.bleedMm,
				marginMm: prev.marginMm,
				gapMm: prev.gapMm,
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
		layout.bleedMm,
		layout.marginMm,
		layout.gapMm,
		layout.rows,
		layout.cols,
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
			const grid = computeCardGrid({
				cardWidthMm: size.widthMm,
				cardHeightMm: size.heightMm,
				bleedMm: prev.bleedMm,
				marginMm: prev.marginMm,
				gapMm: prev.gapMm,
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

	const handleAutoGrid = (checked: boolean) => {
		setLayout((prev) => {
			if (!checked) return { ...prev, autoGrid: false };
			const size = sizeForPreset(
				prev.sizePreset,
				prev.cardWidthMm,
				prev.cardHeightMm
			);
			const grid = computeCardGrid({
				cardWidthMm: size.widthMm,
				cardHeightMm: size.heightMm,
				bleedMm: prev.bleedMm,
				marginMm: prev.marginMm,
				gapMm: prev.gapMm,
			});
			return {
				...prev,
				autoGrid: true,
				cardWidthMm: size.widthMm,
				cardHeightMm: size.heightMm,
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
			title="Card size"
		>
			<Stack spacing={1.5}>
				<TextField
					select
					label="Preset"
					size="small"
					fullWidth
					value={layout.sizePreset}
					onChange={(e) => handlePreset(e.target.value as CardSizePreset)}
				>
					<MenuItem value="poker">
						Poker ({CARD_SIZE_PRESETS.poker.widthMm} × {CARD_SIZE_PRESETS.poker.heightMm} mm)
					</MenuItem>
					<MenuItem value="euro">
						Euro ({CARD_SIZE_PRESETS.euro.widthMm} × {CARD_SIZE_PRESETS.euro.heightMm} mm)
					</MenuItem>
					<MenuItem value="custom">Custom</MenuItem>
				</TextField>

				{isCustom ? (
					<Stack direction="row" spacing={1.5}>
						<TextField
							label="Width (mm)"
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
						<TextField
							label="Height (mm)"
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
					</Stack>
				) : (
					<Typography variant="body2" color="text.secondary">
						{finiteOr(presetSize?.widthMm ?? layout.cardWidthMm, layout.cardWidthMm)} ×{' '}
						{finiteOr(presetSize?.heightMm ?? layout.cardHeightMm, layout.cardHeightMm)} mm
					</Typography>
				)}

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
							inputProps={{ 'aria-label': 'Auto rows and columns' }}
							sx={{
								'& .MuiSwitch-switchBase.Mui-checked': { color: accents.main.accent },
								'& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
									bgcolor: accents.main.accent,
								},
							}}
						/>
					}
					label="Auto rows and columns"
				/>

				<Stack direction="row" spacing={1.5}>
					<TextField
						label="Rows"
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
					<TextField
						label="Columns"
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
				</Stack>
			</Stack>
		</CardsPanelSection>
	);
};

export default CardSizePanel;
