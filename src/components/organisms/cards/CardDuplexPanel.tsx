import { Typography } from '@mui/material';
import FlipOutlinedIcon from '@mui/icons-material/FlipOutlined';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';

/** Stub replaced by feature/cards-duplex. */
const CardDuplexPanel = () => {
	const [layout] = useCardsLayoutAtom();
	return (
		<CardsPanelSection
			tone={accents.marker}
			icon={<FlipOutlinedIcon fontSize="small" />}
			title="Sides"
		>
			<Typography variant="body2" color="text.secondary">
				Mode: {layout.duplexMode}
			</Typography>
		</CardsPanelSection>
	);
};

export default CardDuplexPanel;
