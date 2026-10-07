import { Box, Typography } from '@mui/material';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import { accents, sectionCardSx } from '../../theme/accents';

const BookletWorkspace = () => (
	<Box
		sx={{
			...sectionCardSx(accents.marker),
			p: { xs: 3, md: 5 },
			minHeight: 360,
			display: 'flex',
			flexDirection: 'column',
			alignItems: 'center',
			justifyContent: 'center',
			textAlign: 'center',
			gap: 1.5,
		}}
	>
		<Box
			sx={{
				width: 52,
				height: 52,
				borderRadius: 1,
				display: 'grid',
				placeItems: 'center',
				bgcolor: accents.marker.soft,
				color: accents.marker.accent,
				mb: 0.5,
			}}
		>
			<MenuBookOutlinedIcon sx={{ fontSize: 28 }} />
		</Box>
		<Typography variant="h6" sx={{ color: accents.marker.accent, fontWeight: 700 }}>
			Booklet
		</Typography>
		<Typography variant="body2" color="text.secondary" sx={{ maxWidth: 360 }}>
			Coming soon.
		</Typography>
	</Box>
);

export default BookletWorkspace;
