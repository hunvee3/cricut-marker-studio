import { Typography } from '@mui/material';
import { useSetAtom, useStore } from 'jotai';
import PdfPickerInput from '../molecules/PdfPickerInput';
import { useMainPDFAtom } from '../../store/atoms/mainPDFAtom';
import { useOffsetAtom } from '../../store/atoms/offsetAtom';
import { useCutRegionsAtom } from '../../store/atoms/cutRegionsAtom';
import { documentPathsAtom } from '../../store/atoms/projectAtoms';
import { resetAlignmentDelta } from '../../helpers/resetAlignmentDelta';
import { resetPreviewSession } from '../../helpers/resetPreviewSession';
import { useI18n } from '../../i18n/useI18n';

const MainSettings = () => {
	const { t } = useI18n();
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
				buttonText={pdf ? t('replace') : t('chooseFileButton')}
				inputLabel={t('document')}
				help={t('mainPdfHelp')}
				onFile={handleFile}
			/>
			<Typography
				variant="body2"
				color="text.secondary"
				sx={{ mt: 1.25, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
			>
				{pdf?.file.name ?? t('noDocumentSelected')}
			</Typography>
		</>
	);
};

export default MainSettings;
