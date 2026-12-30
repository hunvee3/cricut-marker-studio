import { Box, Button, LinearProgress } from '@mui/material';
import { accents, sectionCardSx } from '../../theme/accents';

type GeneratePanelProps = {
	/** Idle button label, e.g. "Generate overlay" / "Generate booklet". */
	label: string;
	loading: boolean;
	progress: number;
	ready: boolean;
	onGenerate: () => void;
	/** Skip the card chrome when the button sits in a mobile action bar. */
	bare?: boolean;
};

/**
 * Shared Generate card used by Markers and Booklet (same chrome and progress).
 */
const GeneratePanel = ({
	label,
	loading,
	progress,
	ready,
	onGenerate,
	bare = false,
}: GeneratePanelProps) => (
	<Box
		sx={
			bare
				? undefined
				: {
						...sectionCardSx(accents.generate),
						p: { xs: 1.5, md: 2 },
					}
		}
	>
		<Button
			variant="contained"
			size="large"
			fullWidth
			disabled={loading || !ready}
			onClick={onGenerate}
			sx={{
				bgcolor: accents.generate.accent,
				boxShadow: '0 8px 20px rgba(184, 92, 56, 0.28)',
				'&:hover': { bgcolor: '#a34f30' },
				'&.Mui-disabled': {
					bgcolor: 'rgba(28, 25, 22, 0.12)',
					boxShadow: 'none',
				},
			}}
		>
			{loading ? 'Generating…' : label}
		</Button>
		{loading && (
			<Box sx={{ mt: 1.5 }}>
				<LinearProgress
					variant="determinate"
					value={progress}
					aria-label="PDF generation progress"
					sx={{
						height: 6,
						borderRadius: 99,
						bgcolor: accents.generate.soft,
						'& .MuiLinearProgress-bar': { bgcolor: accents.generate.accent },
					}}
				/>
			</Box>
		)}
	</Box>
);

export default GeneratePanel;
