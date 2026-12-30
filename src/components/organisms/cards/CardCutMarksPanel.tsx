import { Box, MenuItem, Stack, TextField } from '@mui/material';
import ContentCutOutlinedIcon from '@mui/icons-material/ContentCutOutlined';
import { useEffect, useState } from 'react';
import FieldWithHelp from '../../atoms/FieldWithHelp';
import OptionHelp from '../../atoms/OptionHelp';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import { DEFAULT_CARDS_LAYOUT } from '../../../cards/defaults';
import type { CutMarkStyle } from '../../../cards/types';
import { isCutMarkStyle, normalizeCutMarkColor } from '../../../helpers/cardCutMarks';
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

const CardCutMarksPanel = ({ embedded = false }: { embedded?: boolean }) => {
	const { t } = useI18n();
	const [layout, setLayout] = useCardsLayoutAtom();
	const style = resolveCutMarkStyle(layout.cutMarks);
	const color = normalizeCutMarkColor(layout.cutMarkColor);
	const [colorDraft, setColorDraft] = useState(color);
	const marksHidden = style === 'none';

	useEffect(() => {
		setColorDraft(color);
	}, [color]);

	const handleStyle = (value: string) => {
		setLayout((prev) => ({ ...prev, cutMarks: resolveCutMarkStyle(value) }));
	};

	const commitColor = (raw: string) => {
		const next = normalizeCutMarkColor(raw);
		setColorDraft(next);
		setLayout((prev) => ({ ...prev, cutMarkColor: next }));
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
			</Stack>
		</CardsPanelSection>
	);
};

export default CardCutMarksPanel;
