import { Typography } from '@mui/material';
import OpenWithOutlinedIcon from '@mui/icons-material/OpenWithOutlined';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';

/** Stub replaced by feature/cards-duplex-align. */
const CardDuplexAlignPanel = () => (
	<CardsPanelSection
		tone={accents.printerEven}
		icon={<OpenWithOutlinedIcon fontSize="small" />}
		title="Back alignment"
	>
		<Typography variant="body2" color="text.secondary">
			Scale, rotate, and shift backs.
		</Typography>
	</CardsPanelSection>
);

export default CardDuplexAlignPanel;
