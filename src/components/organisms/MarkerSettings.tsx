import { Typography } from '@mui/material';
import UploadInput from '../molecules/UploadInput';
import { useMarkerPDFAtom } from '../../store/atoms/markerPDFAtom';
import { useOffsetAtom } from '../../store/atoms/offsetAtom';
import { useCutRegionsAtom } from '../../store/atoms/cutRegionsAtom';
import { resetAlignmentDelta } from '../../helpers/resetAlignmentDelta';

const MarkerSettings = () => {
	const [pdf, setPdf] = useMarkerPDFAtom();
	const [, setOffset] = useOffsetAtom();
	const [, setCutRegions] = useCutRegionsAtom();
	const handlePDFChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
		const files = event.target.files;
		if (files && files.length > 0) {
			setOffset(resetAlignmentDelta());
			setCutRegions([]);
			setPdf({ file: files[0], url: URL.createObjectURL(files[0]) });
		}
	};
	return (
		<>
			<UploadInput
				buttonText={pdf ? 'Replace' : 'Choose file'}
				inputLabel="Overlay"
				onChange={handlePDFChanged}
			/>
			<Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>
				{pdf?.file.name ?? 'No overlay selected'}
			</Typography>
		</>
	);
};

export default MarkerSettings;
