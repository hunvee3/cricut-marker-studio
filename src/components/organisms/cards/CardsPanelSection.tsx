import { Box, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { sectionCardSx, type AccentTone } from '../../../theme/accents';

const CardsPanelSection = ({
	tone,
	icon,
	title,
	children,
	embedded = false,
}: {
	tone: AccentTone;
	icon: ReactNode;
	title: string;
	children: ReactNode;
	/** Skip the card chrome when the panel sits in a Cards config tab. */
	embedded?: boolean;
}) => {
	if (embedded) {
		return <Box>{children}</Box>;
	}

	return (
		<Box sx={sectionCardSx(tone)}>
			<Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25, pl: 0.5 }}>
				<Box
					sx={{
						width: 28,
						height: 28,
						borderRadius: 1,
						display: 'grid',
						placeItems: 'center',
						bgcolor: tone.soft,
						color: tone.accent,
					}}
				>
					{icon}
				</Box>
				<Typography variant="subtitle1" sx={{ fontWeight: 700, color: tone.accent }}>
					{title}
				</Typography>
			</Stack>
			<Box sx={{ pl: 0.5 }}>{children}</Box>
		</Box>
	);
};

export default CardsPanelSection;
