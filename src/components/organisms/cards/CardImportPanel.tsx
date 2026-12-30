import { Typography } from '@mui/material';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';

/** Stub replaced by feature/cards-import. */
const CardImportPanel = () => (
	<CardsPanelSection
		tone={accents.marker}
		icon={<UploadFileOutlinedIcon fontSize="small" />}
		title="Card images"
	>
		<Typography variant="body2" color="text.secondary">
			Drop front and back images here.
		</Typography>
	</CardsPanelSection>
);

export default CardImportPanel;
