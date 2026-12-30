import { Box, Typography } from '@mui/material';

/** Stub replaced by feature/cards-preview-generate. */
const CardsSheetPreview = () => (
	<Box
		sx={{
			flex: 1,
			minHeight: 240,
			display: 'grid',
			placeItems: 'center',
			border: '1px dashed',
			borderColor: 'divider',
			borderRadius: 1,
			bgcolor: 'rgba(27, 58, 75, 0.03)',
		}}
	>
		<Typography variant="body2" color="text.secondary">
			Sheet preview will appear here.
		</Typography>
	</Box>
);

export default CardsSheetPreview;
