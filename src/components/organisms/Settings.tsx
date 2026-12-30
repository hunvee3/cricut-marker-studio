import {
	Box,
	Button,
	FormControlLabel,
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
import GeneratePanel from '../molecules/GeneratePanel';
import { useState, type ReactNode } from 'react';
import { useMainPDFAtom } from '../../store/atoms/mainPDFAtom';
import { useMarkerPDFAtom } from '../../store/atoms/markerPDFAtom';
import generateMarkers from '../../helpers/generateMarkers';
import { useOutputPDFAtom } from '../../store/atoms/outputPDFAtom';
import { useOffsetAtom } from '../../store/atoms/offsetAtom';
import { useEnableCutAtom } from '../../store/atoms/enableCutAtom';
import { useCutRegionsAtom } from '../../store/atoms/cutRegionsAtom';
import { usePrinterTransformAtom } from '../../store/atoms/printerTransformAtom';
import { useMainRotationAtom } from '../../store/atoms/mainRotationAtom';
import { useMarkerRotationAtom } from '../../store/atoms/markerRotationAtom';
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
	const [mainRotation] = useMainRotationAtom();
	const [markerRotation] = useMarkerRotationAtom();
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
					mainRotation,
					markerRotation,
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
			<GeneratePanel
				label="Generate overlay"
				loading={loading}
				progress={progress}
				ready={ready}
				onGenerate={handleGenerate}
			/>
		</Stack>
	);
};

export default Settings;
