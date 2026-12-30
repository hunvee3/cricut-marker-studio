import { Typography } from '@mui/material';
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsLayoutAtom } from '../../../store/atoms/cardsLayoutAtom';

/** Stub replaced by feature/cards-layout-modes. */
const CardLayoutModePanel = () => {
	const [layout] = useCardsLayoutAtom();
	return (
		<CardsPanelSection
			tone={accents.preview}
			icon={<GridViewOutlinedIcon fontSize="small" />}
			title="Layout"
		>
			<Typography variant="body2" color="text.secondary">
				Mode: {layout.layoutMode}
			</Typography>
		</CardsPanelSection>
	);
};

export default CardLayoutModePanel;
