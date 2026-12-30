import { Typography } from '@mui/material';
import { useSetAtom, useStore } from 'jotai';
import PdfPickerInput from '../molecules/PdfPickerInput';
import { useMainPDFAtom } from '../../store/atoms/mainPDFAtom';
import { useOffsetAtom } from '../../store/atoms/offsetAtom';
import { useCutRegionsAtom } from '../../store/atoms/cutRegionsAtom';
import { documentPathsAtom } from '../../store/atoms/projectAtoms';
import { resetAlignmentDelta } from '../../helpers/resetAlignmentDelta';
import { resetPreviewSession } from '../../helpers/resetPreviewSession';

const MainSettings = () => {
	const store = useStore();
	const [pdf, setPdf] = useMainPDFAtom();
	const [, setOffset] = useOffsetAtom();
	const [, setCutRegions] = useCutRegionsAtom();
	const setPaths = useSetAtom(documentPathsAtom);
	const handleFile = (file: File, path: string | null) => {
		if (pdf?.url) URL.revokeObjectURL(pdf.url);
		setOffset(resetAlignmentDelta());
		setCutRegions([]);
		resetPreviewSession(store);
		setPdf({ file, url: URL.createObjectURL(file) });
		setPaths((prev) => ({ ...prev, main: path }));
	};
	return (
		<>
			<PdfPickerInput
				buttonText={pdf ? 'Replace' : 'Choose file'}
				inputLabel="Document"
				onFile={handleFile}
			/>
			<Typography
				variant="body2"
				color="text.secondary"
				sx={{ mt: 1.25, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
			>
				{pdf?.file.name ?? 'No document selected'}
			</Typography>
		</>
	);
};

export default MainSettings;
