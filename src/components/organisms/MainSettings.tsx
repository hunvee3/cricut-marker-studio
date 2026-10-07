import { Typography } from '@mui/material';
import UploadInput from '../molecules/UploadInput';
import { useMainPDFAtom } from '../../store/atoms/mainPDFAtom';
import { useOffsetAtom } from '../../store/atoms/offsetAtom';
import { useCutRegionsAtom } from '../../store/atoms/cutRegionsAtom';
import { resetAlignmentDelta } from '../../helpers/resetAlignmentDelta';

const MainSettings = () => {
	const [pdf, setPdf] = useMainPDFAtom();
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
				inputLabel="Document"
				onChange={handlePDFChanged}
			/>
			<Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>
				{pdf?.file.name ?? 'No document selected'}
			</Typography>
		</>
	);
};

export default MainSettings;
