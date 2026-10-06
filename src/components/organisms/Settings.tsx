import {
	Accordion,
	AccordionDetails,
	AccordionSummary,
	Button,
	Grid,
	Typography,
} from '@mui/material';
import MainSettings from './MainSettings';
import MarkerSettings from './MarkerSettings';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import { useState } from 'react';
import { useMainPDFAtom } from '../../store/atoms/mainPDFAtom';
import { useMarkerPDFAtom } from '../../store/atoms/markerPDFAtom';
import generateMarkers from '../../helpers/generateMarkers';
import { useOutputPDFAtom } from '../../store/atoms/outputPDFAtom';

const Settings = () => {
	const [mainPdf] = useMainPDFAtom();
	const [markerPdf] = useMarkerPDFAtom();
	const [, setOutputPDF] = useOutputPDFAtom();
	const [loading, setLoading] = useState(false);
	const handleGenerate = async () => {
		setLoading(true);
		// Simulate a generation process
		const outputUrl = await generateMarkers(mainPdf, markerPdf);
		setOutputPDF(outputUrl);
		setLoading(false);
		alert('Generation complete!');
	};

	return (
		<>
			<Accordion defaultExpanded>
				<AccordionSummary
					expandIcon={<ArrowDropDownIcon />}
					aria-controls="panel1-content"
					id="panel1-header"
				>
					<Typography variant="h5" component="span">
						Main Settings
					</Typography>
				</AccordionSummary>
				<AccordionDetails>
					<MainSettings />
				</AccordionDetails>
			</Accordion>
			<Accordion>
				<AccordionSummary
					expandIcon={<ArrowDropDownIcon />}
					aria-controls="panel2-content"
					id="panel2-header"
				>
					<Typography variant="h5" component="span">
						Marker Settings
					</Typography>
				</AccordionSummary>
				<AccordionDetails>
					<MarkerSettings />
				</AccordionDetails>
			</Accordion>
			<Grid container spacing={2} size={12} justifyContent="center">
				{loading ? (
					<Button
						variant="contained"
						color="primary"
						disabled
						sx={{ mt: 2 }}
					>
						Generating...
					</Button>
				) : (
					<Button
						variant="contained"
						color="primary"
						onClick={handleGenerate}
						sx={{ mt: 2 }}
					>
						Generate
					</Button>
				)}
			</Grid>
		</>
	);
};

export default Settings;
