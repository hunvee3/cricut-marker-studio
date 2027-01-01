import {
	Box,
	FormControlLabel,
	MenuItem,
	Stack,
	Switch,
	TextField,
	ToggleButton,
	ToggleButtonGroup,
} from '@mui/material';
import CropFreeOutlinedIcon from '@mui/icons-material/CropFreeOutlined';
import { useEffect, useState } from 'react';
import FieldWithHelp, { HelpLabel } from '../../atoms/FieldWithHelp';
import OptionHelp from '../../atoms/OptionHelp';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import { DEFAULT_CARDS_LAYOUT } from '../../../cards/defaults';
import type { CardBleedMode, DuplexFlip } from '../../../cards/types';
import { finiteOr, nonNegativeMm } from '../../../helpers/cardSizes';
import { computeCardGrid } from '../../../helpers/computeCardGrid';
import { resolvedSlotSize } from '../../../helpers/computeCardsLayout';
import { usePageSizeAtom } from '../../../store/atoms/preferencesAtom';
import {
	normalizeCardBleedMode,
	normalizeDuplexFlip,
} from '../../../helpers/composeCardsSheets';
import { useI18n } from '../../../i18n/useI18n';
import type { MessageKey } from '../../../i18n/messages';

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

const BLEED_MODE_OPTIONS: {
	value: CardBleedMode;
	labelKey: MessageKey;
	helpKey: MessageKey;
}[] = [
	{ value: 'scale', labelKey: 'enlargeArtwork', helpKey: 'enlargeArtworkHelp' },
	{ value: 'expand', labelKey: 'expandEdges', helpKey: 'expandEdgesHelp' },
];

const CardPrintPanel = ({ embedded = false }: { embedded?: boolean }) => {
	const { t } = useI18n();
	const [layout, setLayout] = useCardsLayoutAtom();
	const [pageSize] = usePageSizeAtom();
	const [bleedDraft, setBleedDraft] = useState(
		String(clampSpacingMm(layout.bleedMm, DEFAULT_CARDS_LAYOUT.bleedMm))
	);
	const [marginDraft, setMarginDraft] = useState(
		String(clampSpacingMm(layout.marginMm, DEFAULT_CARDS_LAYOUT.marginMm))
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
		setColorDraft(
			normalizeHexColor(
				layout.backgroundColor,
				DEFAULT_CARDS_LAYOUT.backgroundColor
			)
		);
	}, [layout.backgroundColor]);

	const applySpacing = (
		key: 'bleedMm' | 'marginMm',
		value: number
	) => {
		setLayout((prev) => {
			const next = { ...prev, [key]: value };
			if (!prev.autoGrid) return next;
			const size = resolvedSlotSize(next);
			const grid = computeCardGrid({
				cardWidthMm: size.widthMm,
				cardHeightMm: size.heightMm,
				bleedMm: next.bleedMm,
				marginMm: next.marginMm,
				gapXMm: next.gapXMm,
				gapYMm: next.gapYMm,
				pageSize,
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

	const handleOuterFrame = (checked: boolean) => {
		setLayout((prev) => ({ ...prev, outerFrame: checked }));
	};

	const handleBleedMode = (bleedMode: CardBleedMode) => {
		setLayout((prev) => ({ ...prev, bleedMode }));
	};

	const handleDuplexFlip = (duplexFlip: DuplexFlip) => {
		setLayout((prev) => ({ ...prev, duplexFlip }));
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
			title={t('bleedAndSpacing')}
			embedded={embedded}
		>
			<Stack spacing={1.5}>
				<Stack direction="row" spacing={1.5}>
					<FieldWithHelp
						label={t('bleedMm')}
						help={t('bleedMmHelp')}
					>
						<TextField
							label={t('bleedMm')}
							type="number"
							size="small"
							fullWidth
							value={bleedDraft}
							onChange={(e) => setBleedDraft(e.target.value)}
							onBlur={commitBleed}
							inputProps={spacingFieldProps}
						/>
					</FieldWithHelp>
					<FieldWithHelp
						label={t('marginMm')}
						help={t('marginMmHelp')}
					>
						<TextField
							label={t('marginMm')}
							type="number"
							size="small"
							fullWidth
							value={marginDraft}
							onChange={(e) => setMarginDraft(e.target.value)}
							onBlur={commitMargin}
							inputProps={spacingFieldProps}
						/>
					</FieldWithHelp>
				</Stack>

				<FieldWithHelp
					label={t('bleedMode')}
					help={t('bleedModeHelp')}
				>
					<TextField
						select
						label={t('bleedMode')}
						size="small"
						fullWidth
						value={normalizeCardBleedMode(layout.bleedMode)}
						onChange={(e) =>
							handleBleedMode(normalizeCardBleedMode(e.target.value))
						}
						SelectProps={{
							renderValue: (value) => {
								const mode = normalizeCardBleedMode(value);
								const option = BLEED_MODE_OPTIONS.find((item) => item.value === mode);
								return option ? t(option.labelKey) : t('enlargeArtwork');
							},
						}}
					>
						{BLEED_MODE_OPTIONS.map((option) => (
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

				<Box>
					<HelpLabel
						label={t('duplexFlip')}
						help={t('cardsDuplexFlipHelp')}
					/>
					<ToggleButtonGroup
						exclusive
						size="small"
						fullWidth
						value={normalizeDuplexFlip(layout.duplexFlip)}
						onChange={(_, next: DuplexFlip | null) => {
							if (next) handleDuplexFlip(next);
						}}
						sx={{ mt: 0.75 }}
					>
						<ToggleButton value="long-edge">
							<HelpLabel label={t('longEdge')} help={t('cardsLongEdgeHelp')} />
						</ToggleButton>
						<ToggleButton value="short-edge">
							<HelpLabel label={t('shortEdge')} help={t('cardsShortEdgeHelp')} />
						</ToggleButton>
						<ToggleButton value="none">
							<HelpLabel label={t('noFlip')} help={t('cardsNoFlipHelp')} />
						</ToggleButton>
					</ToggleButtonGroup>
				</Box>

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
							inputProps={{ 'aria-label': t('outerFrames') }}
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
					label={
						<HelpLabel
							label={t('outerFrames')}
							help={t('outerFramesHelp')}
						/>
					}
				/>

				<Stack direction="row" spacing={1.5} alignItems="center">
					<Box
						component="input"
						type="color"
						value={swatchColor}
						aria-label={t('backgroundColor')}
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
					<FieldWithHelp
						label={t('background')}
						help={t('backgroundHelp')}
					>
						<TextField
							label={t('background')}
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
					</FieldWithHelp>
				</Stack>
			</Stack>
		</CardsPanelSection>
	);
};

export default CardPrintPanel;
