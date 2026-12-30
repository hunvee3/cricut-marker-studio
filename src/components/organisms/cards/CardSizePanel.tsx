import { Typography } from '@mui/material';
import StraightenOutlinedIcon from '@mui/icons-material/StraightenOutlined';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';

/** Stub replaced by feature/cards-sizes. */
const CardSizePanel = () => {
	const [layout] = useCardsLayoutAtom();
	return (
		<CardsPanelSection
			tone={accents.main}
			icon={<StraightenOutlinedIcon fontSize="small" />}
			title="Card size"
		>
			<Typography variant="body2" color="text.secondary">
				{layout.cardWidthMm} × {layout.cardHeightMm} mm
			</Typography>
		</CardsPanelSection>
	);
};

export default CardSizePanel;
