import { Box, Typography } from '@mui/material';
import BookletSettings from './BookletSettings';
import BookletSheetPreview from '../molecules/BookletSheetPreview';
import { accents, sectionCardSx } from '../../theme/accents';

const BookletWorkspace = () => (
	<Box
		sx={{
			display: 'grid',
			gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 340px) minmax(0, 1fr)' },
			gap: { xs: 2, md: 3 },
			alignItems: 'stretch',
			width: '100%',
		}}
	>
		<Box sx={{ minWidth: 0, order: { xs: 2, md: 1 } }}>
			<BookletSettings />
		</Box>
		<Box
			sx={{
				...sectionCardSx(accents.preview),
				p: { xs: 1.5, sm: 2, md: 3 },
				minHeight: { xs: 280, md: 420 },
				display: 'flex',
				flexDirection: 'column',
				minWidth: 0,
				order: { xs: 1, md: 2 },
			}}
		>
			<Typography
				variant="h6"
				sx={{
					mb: 1.5,
					pl: 0.5,
					color: accents.preview.accent,
					fontWeight: 700,
					fontSize: { xs: '1.1rem', md: '1.25rem' },
				}}
			>
				Sheet preview
			</Typography>
			<Box
				sx={{
					pl: { xs: 0, sm: 0.5 },
					flex: 1,
					minHeight: 0,
					minWidth: 0,
					width: '100%',
					display: 'flex',
					flexDirection: 'column',
				}}
			>
				<BookletSheetPreview />
			</Box>
		</Box>
	</Box>
);

export default BookletWorkspace;
