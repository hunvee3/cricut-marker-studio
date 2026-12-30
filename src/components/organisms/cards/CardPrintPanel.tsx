import {
	Box,
	FormControlLabel,
	Stack,
	Switch,
	TextField,
} from '@mui/material';
import CropFreeOutlinedIcon from '@mui/icons-material/CropFreeOutlined';
import { useEffect, useState } from 'react';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import { DEFAULT_CARDS_LAYOUT } from '../../../cards/defaults';
import { finiteOr, nonNegativeMm, sizeForPreset } from '../../../helpers/cardSizes';
import { computeCardGrid } from '../../../helpers/computeCardGrid';

const parseMmField = (raw: string, fallback: number): number => {
	if (raw.trim() === '') return fallback;
	const n = Number(raw);
	return Number.isFinite(n) ? n : fallback;
};

const clampSpacingMm = (value: number, fallback: number): number =>
	nonNegativeMm(value, finiteOr(fallback, 0));

const HEX_COLOR = /^#([0-9a-fA-F]{6})$/;
const SHORT_HEX = /^#([0-9a-fA-F]{3})$/;

const normalizeHexColor = (raw: string, fallback: string): string => {
	const trimmed = raw.trim();
	if (trimmed === '') return fallback;
	const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
	if (HEX_COLOR.test(withHash)) return withHash.toLowerCase();
	const short = SHORT_HEX.exec(withHash);
	if (short) {
		const [r, g, b] = short[1];
		return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
	}
	return fallback;
};

const spacingFieldProps = {
	step: 0.1,
	min: 0,
	onKeyDown: (e: { key: string; target: EventTarget }) => {
		if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
	},
};

const CardPrintPanel = () => {
	const [layout, setLayout] = useCardsLayoutAtom();
	const [bleedDraft, setBleedDraft] = useState(
		String(clampSpacingMm(layout.bleedMm, DEFAULT_CARDS_LAYOUT.bleedMm))
	);
	const [marginDraft, setMarginDraft] = useState(
		String(clampSpacingMm(layout.marginMm, DEFAULT_CARDS_LAYOUT.marginMm))
	);
	const [gapDraft, setGapDraft] = useState(
		String(clampSpacingMm(layout.gapMm, DEFAULT_CARDS_LAYOUT.gapMm))
	);
	const [colorDraft, setColorDraft] = useState(
		normalizeHexColor(layout.backgroundColor, DEFAULT_CARDS_LAYOUT.backgroundColor)
	);

	useEffect(() => {
		setBleedDraft(String(clampSpacingMm(layout.bleedMm, DEFAULT_CARDS_LAYOUT.bleedMm)));
	}, [layout.bleedMm]);

	useEffect(() => {
		setMarginDraft(
			String(clampSpacingMm(layout.marginMm, DEFAULT_CARDS_LAYOUT.marginMm))
		);
	}, [layout.marginMm]);

	useEffect(() => {
		setGapDraft(String(clampSpacingMm(layout.gapMm, DEFAULT_CARDS_LAYOUT.gapMm)));
	}, [layout.gapMm]);

	useEffect(() => {
		setColorDraft(
			normalizeHexColor(
				layout.backgroundColor,
				DEFAULT_CARDS_LAYOUT.backgroundColor
			)
		);
	}, [layout.backgroundColor]);

	const applySpacing = (
		key: 'bleedMm' | 'marginMm' | 'gapMm',
		value: number
	) => {
		setLayout((prev) => {
			const next = { ...prev, [key]: value };
			if (!prev.autoGrid) return next;
			const size = sizeForPreset(
				prev.sizePreset,
				prev.cardWidthMm,
				prev.cardHeightMm
			);
			const grid = computeCardGrid({
				cardWidthMm: size.widthMm,
				cardHeightMm: size.heightMm,
				bleedMm: next.bleedMm,
				marginMm: next.marginMm,
				gapMm: next.gapMm,
			});
			return { ...next, rows: grid.rows, cols: grid.cols };
		});
	};

	const commitBleed = () => {
		const fallback = clampSpacingMm(
			layout.bleedMm,
			DEFAULT_CARDS_LAYOUT.bleedMm
		);
		const next = clampSpacingMm(parseMmField(bleedDraft, fallback), fallback);
		setBleedDraft(String(next));
		applySpacing('bleedMm', next);
	};

	const commitMargin = () => {
		const fallback = clampSpacingMm(
			layout.marginMm,
			DEFAULT_CARDS_LAYOUT.marginMm
		);
		const next = clampSpacingMm(parseMmField(marginDraft, fallback), fallback);
		setMarginDraft(String(next));
		applySpacing('marginMm', next);
	};

	const commitGap = () => {
		const fallback = clampSpacingMm(layout.gapMm, DEFAULT_CARDS_LAYOUT.gapMm);
		const next = clampSpacingMm(parseMmField(gapDraft, fallback), fallback);
		setGapDraft(String(next));
		applySpacing('gapMm', next);
	};

	const handleOuterFrame = (checked: boolean) => {
		setLayout((prev) => ({ ...prev, outerFrame: checked }));
	};

	const commitColor = (raw: string) => {
		const fallback = normalizeHexColor(
			layout.backgroundColor,
			DEFAULT_CARDS_LAYOUT.backgroundColor
		);
		const next = normalizeHexColor(raw, fallback);
		setColorDraft(next);
		setLayout((prev) => ({ ...prev, backgroundColor: next }));
	};

	const swatchColor = normalizeHexColor(
		layout.backgroundColor,
		DEFAULT_CARDS_LAYOUT.backgroundColor
	);

	return (
		<CardsPanelSection
			tone={accents.cut}
			icon={<CropFreeOutlinedIcon fontSize="small" />}
			title="Bleed and spacing"
		>
			<Stack spacing={1.5}>
				<Stack direction="row" spacing={1.5}>
					<TextField
						label="Bleed (mm)"
						type="number"
						size="small"
						fullWidth
						value={bleedDraft}
						onChange={(e) => setBleedDraft(e.target.value)}
						onBlur={commitBleed}
						inputProps={spacingFieldProps}
					/>
					<TextField
						label="Margin (mm)"
						type="number"
						size="small"
						fullWidth
						value={marginDraft}
						onChange={(e) => setMarginDraft(e.target.value)}
						onBlur={commitMargin}
						inputProps={spacingFieldProps}
					/>
				</Stack>

				<TextField
					label="Gap (mm)"
					type="number"
					size="small"
					fullWidth
					value={gapDraft}
					onChange={(e) => setGapDraft(e.target.value)}
					onBlur={commitGap}
					inputProps={spacingFieldProps}
				/>

				<FormControlLabel
					sx={{
						m: 0,
						ml: 0,
						'& .MuiSwitch-root': { ml: 0, mr: 1 },
					}}
					control={
						<Switch
							checked={layout.outerFrame}
							onChange={(_, checked) => handleOuterFrame(checked)}
							inputProps={{ 'aria-label': 'Outer frames' }}
							sx={{
								'& .MuiSwitch-switchBase.Mui-checked': {
									color: accents.cut.accent,
								},
								'& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
									bgcolor: accents.cut.accent,
								},
							}}
						/>
					}
					label="Outer frames"
				/>

				<Stack direction="row" spacing={1.5} alignItems="center">
					<Box
						component="input"
						type="color"
						value={swatchColor}
						aria-label="Background color"
						onChange={(e) => commitColor(e.target.value)}
						sx={{
							width: 40,
							height: 40,
							p: 0,
							border: '1px solid',
							borderColor: 'divider',
							borderRadius: 1,
							bgcolor: 'background.paper',
							cursor: 'pointer',
							flexShrink: 0,
						}}
					/>
					<TextField
						label="Background"
						size="small"
						fullWidth
						value={colorDraft}
						onChange={(e) => setColorDraft(e.target.value)}
						onBlur={() => commitColor(colorDraft)}
						inputProps={{
							spellCheck: false,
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

export default CardPrintPanel;
