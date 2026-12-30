import { Stack } from '@mui/material';
import CardImportPanel from './cards/CardImportPanel';
import CardDeckList from './cards/CardDeckList';
import CardSizePanel from './cards/CardSizePanel';
import CardDuplexPanel from './cards/CardDuplexPanel';
import CardPrintPanel from './cards/CardPrintPanel';
import CardCutMarksPanel from './cards/CardCutMarksPanel';
import CardLayoutModePanel from './cards/CardLayoutModePanel';
import CardDuplexAlignPanel from './cards/CardDuplexAlignPanel';

const CardsSettings = () => (
	<Stack spacing={1.5}>
		<CardImportPanel />
		<CardDeckList />
		<CardSizePanel />
		<CardDuplexPanel />
		<CardPrintPanel />
		<CardCutMarksPanel />
		<CardLayoutModePanel />
		<CardDuplexAlignPanel />
	</Stack>
);

export default CardsSettings;
