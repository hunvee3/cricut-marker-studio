import {
	Box,
	Button,
	FormControlLabel,
	LinearProgress,
	Stack,
	Switch,
	Typography,
} from '@mui/material';
import ContentCutOutlinedIcon from '@mui/icons-material/ContentCutOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import MainSettings from './MainSettings';
import MarkerSettings from './MarkerSettings';
import PrinterCompensationPanel from '../molecules/PrinterCompensationPanel';
import { useState, type ReactNode } from 'react';
import { useMainPDFAtom } from '../../store/atoms/mainPDFAtom';
import { useMarkerPDFAtom } from '../../store/atoms/markerPDFAtom';
import generateMarkers from '../../helpers/generateMarkers';
import { useOutputPDFAtom } from '../../store/atoms/outputPDFAtom';
import { useOffsetAtom } from '../../store/atoms/offsetAtom';
import { useEnableCutAtom } from '../../store/atoms/enableCutAtom';
import { useCutRegionsAtom } from '../../store/atoms/cutRegionsAtom';
import { usePrinterTransformAtom } from '../../store/atoms/printerTransformAtom';
import { accents, sectionCardSx, type AccentTone } from '../../theme/accents';

const Section = ({
	tone,
	icon,
	title,
	children,
}: {
	tone: AccentTone;
	icon: ReactNode;
	title: string;
	children: ReactNode;
}) => (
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

const Settings = () => {
	const [mainPdf] = useMainPDFAtom();
	const [markerPdf] = useMarkerPDFAtom();
	const [offset] = useOffsetAtom();
	const [enableCut, setEnableCut] = useEnableCutAtom();
	const [cutRegions, setCutRegions] = useCutRegionsAtom();
	const [printerTransform] = usePrinterTransformAtom();
	const [, setOutputPDF] = useOutputPDFAtom();
	const [loading, setLoading] = useState(false);
	const [progress, setProgress] = useState(0);

	const ready = Boolean(mainPdf && markerPdf);

	const handleGenerate = async () => {
		setLoading(true);
		setProgress(4);
		try {
			const outputUrl = await generateMarkers(
				mainPdf,
				markerPdf,
				offset,
				setProgress,
				{
					enableCut,
					cutRegions,
					printerCompensation: printerTransform,
				}
			);
			setOutputPDF(outputUrl);
			window.open(outputUrl, '_blank');
		} catch (error) {
			console.error(error);
			alert(
				error instanceof Error
					? error.message
					: 'Generation failed. Please try again.'
			);
		} finally {
			setLoading(false);
			setProgress(0);
		}
	};

	return (
		<Stack spacing={1.75}>
			<Section
				tone={accents.main}
				icon={<DescriptionOutlinedIcon sx={{ fontSize: 18 }} />}
				title="Main PDF"
			>
				<MainSettings />
			</Section>
			<Section
				tone={accents.marker}
				icon={<LayersOutlinedIcon sx={{ fontSize: 18 }} />}
				title="Marker PDF"
			>
				<MarkerSettings />
			</Section>
			<Section
				tone={accents.cut}
				icon={<ContentCutOutlinedIcon sx={{ fontSize: 18 }} />}
				title="Cut"
			>
				<FormControlLabel
					control={
						<Switch
							checked={enableCut}
							onChange={(_, checked) => setEnableCut(checked)}
							inputProps={{ 'aria-label': 'Enable cut' }}
							sx={{
								'& .MuiSwitch-switchBase.Mui-checked': { color: accents.cut.accent },
								'& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': {
									bgcolor: accents.cut.accent,
								},
							}}
						/>
					}
					label="Enable cut"
				/>
				<Button
					variant="outlined"
					size="small"
					disabled={cutRegions.length === 0}
					onClick={() => setCutRegions([])}
					sx={{
						mt: 1,
						borderColor: accents.cut.accent,
						color: accents.cut.accent,
						'&:hover': {
							borderColor: accents.cut.accent,
							bgcolor: accents.cut.soft,
						},
					}}
				>
					Clear all
				</Button>
			</Section>
			<PrinterCompensationPanel />
			<Box
				sx={{
					...sectionCardSx(accents.generate),
					p: 2,
				}}
			>
				<Button
					variant="contained"
					size="large"
					fullWidth
					disabled={loading || !ready}
					onClick={handleGenerate}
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
					{loading ? 'Generating…' : 'Generate overlay'}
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
						<Typography
							variant="caption"
							color="text.secondary"
							sx={{ display: 'block', mt: 0.75 }}
						>
							{progress < 40
								? 'Reading documents'
								: progress < 85
									? 'Placing marker pages'
									: progress < 95
										? 'Applying printer compensation'
										: 'Saving PDF'}{' '}
							· {progress}%
						</Typography>
					</Box>
				)}
				{!ready && !loading && (
					<Typography
						variant="caption"
						color="text.secondary"
						sx={{ display: 'block', mt: 1 }}
					>
						Add both PDFs to generate.
					</Typography>
				)}
			</Box>
		</Stack>
	);
};

export default Settings;
