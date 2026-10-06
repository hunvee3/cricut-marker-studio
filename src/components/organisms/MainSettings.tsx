import UploadInput from '../molecules/UploadInput';
import { useMainPDFAtom } from '../../store/atoms/mainPDFAtom';

const MainSettings = () => {
	const [, setPdf] = useMainPDFAtom();
	const handlePDFChanged = (event: React.ChangeEvent<HTMLInputElement>) => {
		const files = event.target.files;
		if (files && files.length > 0) {
			setPdf({ file: files[0], url: URL.createObjectURL(files[0]) });
		}
	};
	return (
		<>
			<UploadInput
				buttonText={'Upload'}
				inputLabel={'Upload PDF:'}
				onChange={handlePDFChanged}
			/>
			{/* <RotationSettings/>
                <SkewingSettings/> */}
		</>
	);
};

export default MainSettings;
