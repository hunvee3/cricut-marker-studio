import { MenuItem, Stack, TextField, Typography } from '@mui/material';
import ContentCutOutlinedIcon from '@mui/icons-material/ContentCutOutlined';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';
import { DEFAULT_CARDS_LAYOUT } from '../../../cards/defaults';
import type { CutMarkStyle } from '../../../cards/types';
import { isCutMarkStyle } from '../../../helpers/cardCutMarks';

const CUT_MARK_OPTIONS: {
	value: CutMarkStyle;
	label: string;
	explanation: string;
}[] = [
	{
		value: 'none',
		label: 'None',
		explanation: 'Print cards without cut guides.',
	},
	{
		value: 'normal',
		label: 'Normal',
		explanation: 'Short ticks at trim corners, outside the card.',
	},
	{
		value: 'cross',
		label: 'Cross',
		explanation: 'Crop-mark crosses centred on each trim corner.',
	},
	{
		value: 'perforation',
		label: 'Perforation',
		explanation: 'Dashed lines along the trim edges.',
	},
	{
		value: 'to-edge',
		label: 'To-edge',
		explanation: 'Cut lines that continue to the page edge.',
	},
];

const resolveCutMarkStyle = (value: string): CutMarkStyle =>
	isCutMarkStyle(value) ? value : DEFAULT_CARDS_LAYOUT.cutMarks;

const CardCutMarksPanel = () => {
	const [layout, setLayout] = useCardsLayoutAtom();
	const style = resolveCutMarkStyle(layout.cutMarks);
	const selected =
		CUT_MARK_OPTIONS.find((option) => option.value === style) ??
		CUT_MARK_OPTIONS[1];

	const handleStyle = (value: string) => {
		setLayout((prev) => ({ ...prev, cutMarks: resolveCutMarkStyle(value) }));
	};

	return (
		<CardsPanelSection
			tone={accents.cut}
			icon={<ContentCutOutlinedIcon fontSize="small" />}
			title="Cut marks"
		>
			<Stack spacing={1.25}>
				<TextField
					select
					label="Style"
					size="small"
					fullWidth
					value={style}
					onChange={(e) => handleStyle(e.target.value)}
				>
					{CUT_MARK_OPTIONS.map((option) => (
						<MenuItem key={option.value} value={option.value}>
							{option.label}
						</MenuItem>
					))}
				</TextField>
				<Typography variant="body2" color="text.secondary">
					{selected.explanation}
				</Typography>
			</Stack>
		</CardsPanelSection>
	);
};

export default CardCutMarksPanel;
