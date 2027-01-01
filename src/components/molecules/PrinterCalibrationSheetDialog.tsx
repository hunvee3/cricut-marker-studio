import {
	Alert,
	Button,
	DialogActions,
	DialogContent,
	DialogTitle,
	Stack,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from '@mui/material';
import { useState } from 'react';
import { HelpLabel } from '../atoms/FieldWithHelp';
import { buildCalibrationPdf } from '../../helpers/buildCalibrationPdf';
import type { FlipStyle } from '../../helpers/calibrationTypes';
import { useCalibrationFlipAtom } from '../../store/atoms/calibrationFlipAtom';
import { resolveCalibrationPageSize } from '../../helpers/resolveCalibrationPageSize';
import type { MainPDF } from '../../store/atoms/mainPDFAtom';
import { getPortraitPagePt } from '../../helpers/pageSize';
import { usePageSizeAtom, useTargetDpiAtom } from '../../store/atoms/preferencesAtom';
import AppDialog from './AppDialog';
import { useI18n } from '../../i18n/useI18n';

type Props = {
	open: boolean;
	onClose: () => void;
	mainPdf: MainPDF | undefined;
};

/** Prints a 2-page calibration sheet with graduated marks so offsets can be measured by hand. */
const PrinterCalibrationSheetDialog = ({ open, onClose, mainPdf }: Props) => {
	const { t } = useI18n();
	const [pageSize] = usePageSizeAtom();
	const [targetDpi] = useTargetDpiAtom();
	const [flipStyle, setFlipStyle] = useCalibrationFlipAtom();
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const handlePrint = async () => {
		setBusy(true);
		setError(null);
		try {
			const size = await resolveCalibrationPageSize(mainPdf);
			const fallback = getPortraitPagePt(pageSize);
			const bytes = await buildCalibrationPdf(
				size?.widthPt ?? fallback.width,
				size?.heightPt ?? fallback.height,
				flipStyle,
				targetDpi
			);
			const url = URL.createObjectURL(
				new Blob([bytes as BlobPart], { type: 'application/pdf' })
			);
			window.open(url, '_blank');
		} catch (err) {
			setError(err instanceof Error ? err.message : t('couldNotBuildCalibration'));
		} finally {
			setBusy(false);
		}
	};

	return (
		<AppDialog open={open} onClose={onClose} fullWidth maxWidth="sm">
			<DialogTitle>{t('printCalibrationSheet')}</DialogTitle>
			<DialogContent dividers>
				<Stack spacing={1.75}>
					<Typography variant="body2">
						{t('calibrationIntro', { pageSize })}
					</Typography>

					<Stack spacing={0.75}>
						<Typography variant="subtitle2">{t('duplexFlip')}</Typography>
						<ToggleButtonGroup
							exclusive
							size="small"
							value={flipStyle}
							onChange={(_, next: FlipStyle | null) => {
								if (next) setFlipStyle(next);
							}}
						>
							<ToggleButton value="long-edge">
								<HelpLabel
									label={t('longEdge')}
									help={t('longEdgeHelp')}
								/>
							</ToggleButton>
							<ToggleButton value="short-edge">
								<HelpLabel
									label={t('shortEdge')}
									help={t('shortEdgeHelp')}
								/>
							</ToggleButton>
							<ToggleButton value="refeed">
								<HelpLabel
									label={t('refeedByHand')}
									help={t('refeedByHandHelp')}
								/>
							</ToggleButton>
						</ToggleButtonGroup>
						{flipStyle === 'refeed' && (
							<Typography variant="caption" color="text.secondary">
								{t('refeedHint')}
							</Typography>
						)}
					</Stack>

					<Typography variant="subtitle2">{t('howToMeasure')}</Typography>
					<Typography variant="body2" component="div">
						<ol style={{ margin: 0, paddingLeft: 20 }}>
							<li>{t('measureStep1')}</li>
							<li>{t('measureStep2')}</li>
							<li>{t('measureStep3')}</li>
							<li>{t('measureStep4')}</li>
							<li>{t('measureStep5')}</li>
							<li>{t('measureStep6')}</li>
						</ol>
					</Typography>

					{error && <Alert severity="error">{error}</Alert>}
				</Stack>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>{t('close')}</Button>
				<Button variant="contained" onClick={() => void handlePrint()} disabled={busy}>
					{busy ? t('building') : t('openCalibrationPdf')}
				</Button>
			</DialogActions>
		</AppDialog>
	);
};

export default PrinterCalibrationSheetDialog;
