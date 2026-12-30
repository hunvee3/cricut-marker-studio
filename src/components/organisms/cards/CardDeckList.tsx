import { Typography } from '@mui/material';
import StyleOutlinedIcon from '@mui/icons-material/StyleOutlined';
import CardsPanelSection from './CardsPanelSection';
import { accents } from '../../../theme/accents';
import { useCardsDeckAtom } from '../../../store/atoms/cardsDeckAtom';

/** Stub replaced by feature/cards-deck-ops. */
const CardDeckList = () => {
	const [deck] = useCardsDeckAtom();
	return (
		<CardsPanelSection
			tone={accents.main}
			icon={<StyleOutlinedIcon fontSize="small" />}
			title="Deck"
		>
			<Typography variant="body2" color="text.secondary">
				{deck.length === 0 ? 'No cards yet.' : `${deck.length} card${deck.length === 1 ? '' : 's'}.`}
			</Typography>
		</CardsPanelSection>
	);
};

export default CardDeckList;
