import { Box, Typography } from '@mui/material';
import { useState } from 'react';
import OverlayPreview from '../molecules/OverlayPreview';
import GeneratePanel from '../molecules/GeneratePanel';
import Settings from './Settings';
import { accents, sectionCardSx } from '../../theme/accents';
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
import { usePageSizeAtom, useTargetDpiAtom } from '../../store/atoms/preferencesAtom';
import { useI18n } from '../../i18n/useI18n';

const MarkersWorkspace = () => {
	const { t } = useI18n();
	const [mainPdf] = useMainPDFAtom();
	const [markerPdf] = useMarkerPDFAtom();
	const [offset] = useOffsetAtom();
	const [enableCut] = useEnableCutAtom();
	const [cutRegions] = useCutRegionsAtom();
	const [printerTransform] = usePrinterTransformAtom();
	const [mainRotation] = useMainRotationAtom();
	const [markerRotation] = useMarkerRotationAtom();
	const [pageSize] = usePageSizeAtom();
	const [targetDpi] = useTargetDpiAtom();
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
					pageSize,
					targetDpi,
				}
			);
			setOutputPDF(outputUrl);
			window.open(outputUrl, '_blank');
		} catch (error) {
			console.error(error);
			alert(
				error instanceof Error
					? error.message
					: t('generationFailed')
			);
		} finally {
			setLoading(false);
			setProgress(0);
		}
	};

	const generate = (
		<GeneratePanel
			label={t('generateOverlay')}
			loading={loading}
			progress={progress}
			ready={ready}
			onGenerate={handleGenerate}
			bare
			compact
		/>
	);

	return (
		<Box
			sx={{
				display: 'grid',
				gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 340px) minmax(0, 1fr)' },
				gridTemplateAreas: {
					xs: `"actions" "settings" "preview"`,
					md: `"actions actions" "settings preview"`,
				},
				gap: { xs: 2, md: 3 },
				alignItems: 'stretch',
				width: '100%',
			}}
		>
			<Box sx={{ gridArea: 'actions', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', minWidth: 0 }}>{generate}</Box>
			<Box sx={{ minWidth: 0, gridArea: 'settings' }}>
				<Settings />
			</Box>
			<Box
				sx={{
					...sectionCardSx(accents.preview),
					p: { xs: 1.5, sm: 2, md: 3 },
					minHeight: { xs: 320, md: 420 },
					display: 'flex',
					flexDirection: 'column',
					minWidth: 0,
					gridArea: 'preview',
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
					{t('overlayPreview')}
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
					<OverlayPreview />
				</Box>
			</Box>
		</Box>
	);
};

export default MarkersWorkspace;
