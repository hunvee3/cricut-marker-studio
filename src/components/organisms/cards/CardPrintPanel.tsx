import { Typography } from '@mui/material';
import CropFreeOutlinedIcon from '@mui/icons-material/CropFreeOutlined';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';

/** Stub replaced by feature/cards-print-style. */
const CardPrintPanel = () => (
	<CardsPanelSection
		tone={accents.cut}
		icon={<CropFreeOutlinedIcon fontSize="small" />}
		title="Bleed and spacing"
	>
		<Typography variant="body2" color="text.secondary">
			Bleed, margins, gap, frames, and background.
		</Typography>
	</CardsPanelSection>
);

export default CardPrintPanel;
