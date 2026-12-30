import { Typography } from '@mui/material';
import ContentCutOutlinedIcon from '@mui/icons-material/ContentCutOutlined';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';

/** Stub replaced by feature/cards-cut-marks. */
const CardCutMarksPanel = () => (
	<CardsPanelSection
		tone={accents.cut}
		icon={<ContentCutOutlinedIcon fontSize="small" />}
		title="Cut marks"
	>
		<Typography variant="body2" color="text.secondary">
			Normal, cross, perforation, and to-edge marks.
		</Typography>
	</CardsPanelSection>
);

export default CardCutMarksPanel;
