import {
	Alert,
	Button,
	Dialog,
	DialogActions,
	DialogContent,
	DialogTitle,
	Stack,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from '@mui/material';
import { useState } from 'react';
import { buildCalibrationPdf } from '../../helpers/buildCalibrationPdf';
import type { FlipStyle } from '../../helpers/calibrationTypes';
import { MM_TO_PT } from '../../helpers/mmToPdfPoints';
import { resolveCalibrationPageSize } from '../../helpers/resolveCalibrationPageSize';
import type { MainPDF } from '../../store/atoms/mainPDFAtom';

const A4_WIDTH_PT = 210 * MM_TO_PT;
const A4_HEIGHT_PT = 297 * MM_TO_PT;

type Props = {
	open: boolean;
	onClose: () => void;
	mainPdf: MainPDF | undefined;
};

/** Prints a 2-page calibration sheet with graduated marks so offsets can be measured by hand. */
const PrinterCalibrationSheetDialog = ({ open, onClose, mainPdf }: Props) => {
	const [flipStyle, setFlipStyle] = useState<FlipStyle>('long-edge');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const handlePrint = async () => {
		setBusy(true);
		setError(null);
		try {
			const size = await resolveCalibrationPageSize(mainPdf);
			const bytes = await buildCalibrationPdf(
				size?.widthPt ?? A4_WIDTH_PT,
				size?.heightPt ?? A4_HEIGHT_PT,
				flipStyle
			);
			const url = URL.createObjectURL(
				new Blob([bytes as BlobPart], { type: 'application/pdf' })
			);
			window.open(url, '_blank');
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Could not build the calibration sheet.');
		} finally {
			setBusy(false);
		}
	};

	return (
		<Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
			<DialogTitle>Print calibration sheet</DialogTitle>
			<DialogContent dividers>
				<Stack spacing={1.75}>
					<Typography variant="body2">
						Prints a 2-page sheet (front and back) with nine marks. The front has
						1 mm graduations on every mark and mm rulers, so you can measure
						without a ruler. The sheet uses your main PDF's page size, or A4 when
						none is loaded.
					</Typography>

					<Stack spacing={0.75}>
						<Typography variant="subtitle2">Duplex flip</Typography>
						<ToggleButtonGroup
							exclusive
							size="small"
							value={flipStyle}
							onChange={(_, next: FlipStyle | null) => {
								if (next) setFlipStyle(next);
							}}
						>
							<ToggleButton value="long-edge">Long edge</ToggleButton>
							<ToggleButton value="short-edge">Short edge</ToggleButton>
							<ToggleButton value="refeed">Re-feed by hand</ToggleButton>
						</ToggleButtonGroup>
						{flipStyle === 'refeed' && (
							<Typography variant="caption" color="text.secondary">
								Front feeder: print page 1 only. Take the sheet out with the printed face
								up, rotate it 180° in the plane (do not flip it over), put it back in the
								feeder and print page 2 only.
							</Typography>
						)}
					</Stack>

					<Typography variant="subtitle2">How to measure</Typography>
					<Typography variant="body2" component="div">
						<ol style={{ margin: 0, paddingLeft: 20 }}>
							<li>Print both sides at 100% (actual size, no fit-to-page), using the same flip.</li>
							<li>Lay the sheet on a light pad or window, front face up.</li>
							<li>
								At each numbered mark, read where the back dot sits against the front
								ticks: how far right/left and up/down, in mm.
							</li>
							<li>
								Enter the opposite in Printer compensation, Even tab. Back lower by 2 mm:
								Y = -2. Back too far right by 1 mm: X = -1.
							</li>
							<li>
								Rotation: if the offset grows steadily away from mark 1, enter the angle
								(offset difference / distance between marks); positive is counter-clockwise.
							</li>
							<li>Reprint and re-check until the marks line up.</li>
						</ol>
					</Typography>

					{error && <Alert severity="error">{error}</Alert>}
				</Stack>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>Close</Button>
				<Button variant="contained" onClick={() => void handlePrint()} disabled={busy}>
					{busy ? 'Building...' : 'Open calibration PDF'}
				</Button>
			</DialogActions>
		</Dialog>
	);
};

export default PrinterCalibrationSheetDialog;