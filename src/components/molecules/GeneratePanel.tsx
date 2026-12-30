import { Box, Button, LinearProgress } from '@mui/material';
import { useI18n } from '../../i18n/useI18n';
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
	/** Shrink the button so it can sit in a toolbar. */
	compact?: boolean;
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
	compact = false,
}: GeneratePanelProps) => {
	const { t } = useI18n();
	return (
	<Box
		sx={
			bare
				? { minWidth: compact ? 0 : undefined }
				: {
						...sectionCardSx(accents.generate),
						p: { xs: 1.5, md: 2 },
					}
		}
	>
		<Button
			variant="contained"
			size={compact ? 'medium' : 'large'}
			fullWidth={!compact}
			disabled={loading || !ready}
			onClick={onGenerate}
			sx={{
				whiteSpace: 'nowrap',
				px: compact ? 2 : undefined,
				bgcolor: accents.generate.accent,
				boxShadow: '0 8px 20px rgba(184, 92, 56, 0.28)',
				'&:hover': { bgcolor: '#a34f30' },
				'&.Mui-disabled': {
					bgcolor: 'rgba(28, 25, 22, 0.12)',
					boxShadow: 'none',
				},
			}}
		>
			{loading ? t('generating') : label}
		</Button>
		{loading && (
			<Box sx={{ mt: compact ? 0.75 : 1.5 }}>
				<LinearProgress
					variant="determinate"
					value={progress}
					aria-label={t('pdfGenerationProgress')}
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
};

export default GeneratePanel;
