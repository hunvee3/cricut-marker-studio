import { Box, Typography } from '@mui/material';
import OverlayPreview from '../molecules/OverlayPreview';
import Settings from './Settings';
import { accents, sectionCardSx } from '../../theme/accents';

const MarkersWorkspace = () => (
	<Box
		sx={{
			display: 'grid',
			gridTemplateColumns: { xs: '1fr', md: '340px 1fr' },
			gap: 3,
			alignItems: 'stretch',
		}}
	>
		<Box sx={{ minWidth: 0 }}>
			<Settings />
		</Box>
		<Box
			sx={{
				...sectionCardSx(accents.preview),
				p: { xs: 2, md: 3 },
				height: '100%',
				minHeight: { xs: 360, md: 0 },
				display: 'flex',
				flexDirection: 'column',
				minWidth: 0,
			}}
		>
			<Typography
				variant="h6"
				sx={{ mb: 1.5, pl: 0.5, color: accents.preview.accent, fontWeight: 700 }}
			>
				Overlay preview
			</Typography>
			<Box
				sx={{
					pl: 0.5,
					flex: 1,
					minHeight: 0,
					display: 'flex',
					flexDirection: 'column',
				}}
			>
				<OverlayPreview />
			</Box>
		</Box>
	</Box>
);

export default MarkersWorkspace;
