import { Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import ContentCutOutlinedIcon from '@mui/icons-material/ContentCutOutlined';
import { useEffect, useMemo, useState } from 'react';
import FieldWithHelp from '../../atoms/FieldWithHelp';
import OptionHelp from '../../atoms/OptionHelp';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import { useCardsAdvancedSlotsAtom } from '../../../store/atoms/cardsAdvancedSlotsAtom';
import { usePageSizeAtom } from '../../../store/atoms/preferencesAtom';
import { DEFAULT_CARDS_LAYOUT } from '../../../cards/defaults';
import type { CutMarkStyle } from '../../../cards/types';
import { isCutMarkStyle, normalizeCutMarkColor } from '../../../helpers/cardCutMarks';
import {
	buildCutGridDrawing,
	clampCutGridRadiusMm,
	CUT_GRID_SVG_FILE_NAME,
	DEFAULT_CUT_GRID_RADIUS_MM,
	firstSheetCutSlots,
	formatCutGridMm,
} from '../../../helpers/cardCutGridSvg';
import { useI18n } from '../../../i18n/useI18n';
import type { MessageKey } from '../../../i18n/messages';

const CUT_MARK_OPTIONS: {
	value: CutMarkStyle;
	labelKey: MessageKey;
	helpKey: MessageKey;
}[] = [
	{ value: 'none', labelKey: 'cutNone', helpKey: 'cutNoneHelp' },
	{ value: 'normal', labelKey: 'cutNormal', helpKey: 'cutNormalHelp' },
	{ value: 'cross', labelKey: 'cutCross', helpKey: 'cutCrossHelp' },
	{ value: 'perforation', labelKey: 'cutPerforation', helpKey: 'cutPerforationHelp' },
	{ value: 'to-edge', labelKey: 'cutToEdge', helpKey: 'cutToEdgeHelp' },
];

const resolveCutMarkStyle = (value: string): CutMarkStyle =>
	isCutMarkStyle(value) ? value : DEFAULT_CARDS_LAYOUT.cutMarks;

const downloadSvg = (markup: string, fileName: string) => {
	const blob = new Blob([markup], { type: 'image/svg+xml' });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = fileName;
	anchor.click();
	URL.revokeObjectURL(url);
};

const CardCutMarksPanel = ({ embedded = false }: { embedded?: boolean }) => {
	const { t } = useI18n();
	const [layout, setLayout] = useCardsLayoutAtom();
	const [advancedSlots] = useCardsAdvancedSlotsAtom();
	const [pageSize] = usePageSizeAtom();
	const style = resolveCutMarkStyle(layout.cutMarks);
	const color = normalizeCutMarkColor(layout.cutMarkColor);
	const [colorDraft, setColorDraft] = useState(color);
	const marksHidden = style === 'none';
	const radiusMm = Number.isFinite(layout.cutGridRadiusMm)
		? layout.cutGridRadiusMm
		: DEFAULT_CUT_GRID_RADIUS_MM;
	const [radiusDraft, setRadiusDraft] = useState(formatCutGridMm(radiusMm));

	const slots = useMemo(
		() => firstSheetCutSlots(layout, advancedSlots, pageSize),
		[layout, advancedSlots, pageSize]
	);
	const drawing = useMemo(
		() => buildCutGridDrawing(layout, advancedSlots, radiusMm, pageSize),
		[layout, advancedSlots, radiusMm, pageSize]
	);

	useEffect(() => {
		setColorDraft(color);
	}, [color]);

	useEffect(() => {
		setRadiusDraft(formatCutGridMm(radiusMm));
	}, [radiusMm]);

	useEffect(() => {
		const next = clampCutGridRadiusMm(radiusMm, slots, DEFAULT_CUT_GRID_RADIUS_MM);
		if (next !== radiusMm) {
			setLayout((prev) => ({ ...prev, cutGridRadiusMm: next }));
		}
	}, [radiusMm, setLayout, slots]);

	const handleStyle = (value: string) => {
		setLayout((prev) => ({ ...prev, cutMarks: resolveCutMarkStyle(value) }));
	};

	const commitColor = (raw: string) => {
		const next = normalizeCutMarkColor(raw);
		setColorDraft(next);
		setLayout((prev) => ({ ...prev, cutMarkColor: next }));
	};

	const commitRadius = (raw: string) => {
		const parsed = Number(raw);
		if (raw.trim() === '' || !Number.isFinite(parsed) || parsed < 0) {
			setRadiusDraft(formatCutGridMm(radiusMm));
			return;
		}
		const next = clampCutGridRadiusMm(parsed, slots, radiusMm);
		setLayout((prev) => ({ ...prev, cutGridRadiusMm: next }));
		setRadiusDraft(formatCutGridMm(next));
	};

	const handleDownload = () => {
		if (!drawing) return;
		downloadSvg(drawing.markup, drawing.fileName || CUT_GRID_SVG_FILE_NAME);
	};

	return (
		<CardsPanelSection
			tone={accents.cut}
			icon={<ContentCutOutlinedIcon fontSize="small" />}
			title={t('cutMarks')}
			embedded={embedded}
		>
			<Stack spacing={1.25}>
				<FieldWithHelp
					label={t('cutMarkStyle')}
					help={t('cutMarkStyleHelp')}
				>
					<TextField
						select
						label={t('cutMarkStyle')}
						size="small"
						fullWidth
						value={style}
						onChange={(e) => handleStyle(e.target.value)}
						SelectProps={{
							renderValue: (value) => {
								const option = CUT_MARK_OPTIONS.find((item) => item.value === value);
								return option ? t(option.labelKey) : String(value);
							},
						}}
					>
						{CUT_MARK_OPTIONS.map((option) => (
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
									<OptionHelp text={t(option.helpKey)} label={t(option.labelKey)} />
								</Box>
							</MenuItem>
						))}
					</TextField>
				</FieldWithHelp>

				<Stack direction="row" spacing={1.5} alignItems="center">
					<Box
						component="input"
						type="color"
						value={color}
						disabled={marksHidden}
						aria-label={t('cutMarkColor')}
						onChange={(e) => commitColor(e.target.value)}
						sx={{
							width: 40,
							height: 40,
							p: 0,
							border: '1px solid',
							borderColor: 'divider',
							borderRadius: 1,
							bgcolor: 'background.paper',
							cursor: marksHidden ? 'default' : 'pointer',
							flexShrink: 0,
							opacity: marksHidden ? 0.4 : 1,
						}}
					/>
					<FieldWithHelp
						label={t('colour')}
						help={t('cutMarkColorHelp')}
					>
						<TextField
							label={t('colour')}
							size="small"
							fullWidth
							disabled={marksHidden}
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

				<Stack spacing={1.25}>
					<Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
						{t('plotterSvg')}
					</Typography>

					<FieldWithHelp
						label={t('cutGridRadius')}
						help={t('cutGridRadiusHelp')}
					>
						<TextField
							label={t('cutGridRadius')}
							size="small"
							fullWidth
							type="number"
							value={radiusDraft}
							disabled={!drawing}
							onChange={(e) => setRadiusDraft(e.target.value)}
							onBlur={() => commitRadius(radiusDraft)}
							inputProps={{
								step: 0.1,
								min: 0,
								onKeyDown: (e) => {
									if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
								},
							}}
						/>
					</FieldWithHelp>

					<Typography variant="body2" color="text.secondary">
						{drawing
							? t('cutGridSizeNote', {
									width: formatCutGridMm(drawing.widthMm),
									height: formatCutGridMm(drawing.heightMm),
								})
							: t('cutGridSizeEmpty')}
					</Typography>

					{!drawing && (
						<Typography variant="body2" color="text.secondary">
							{t('cutGridEmpty')}
						</Typography>
					)}

					<Button
						variant="outlined"
						onClick={handleDownload}
						disabled={!drawing}
					>
						{t('cutGridDownload')}
					</Button>
				</Stack>
			</Stack>
		</CardsPanelSection>
	);
};

export default CardCutMarksPanel;
