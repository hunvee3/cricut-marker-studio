import UploadInput from '../molecules/UploadInput';
import { useMarkerPDFAtom } from '../../store/atoms/markerPDFAtom';

const MarkerSettings = () => {
	const [, setPdf] = useMarkerPDFAtom();
	const handlePDFChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
		const files = event.target.files;
		if (files && files.length > 0) {
			setPdf({ file: files[0], url: URL.createObjectURL(files[0]) });
		}
	};
	return (
		<UploadInput
			buttonText={'Upload'}
			inputLabel={'Upload Markers PDF:'}
			onChange={handlePDFChanged}
		/>
	);
};

export default MarkerSettings;
