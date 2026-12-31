import UploadInput from './UploadInput';

type PdfPickerInputProps = {
	buttonText: string;
	inputLabel: string;
	help?: string;
	/** `path` is always null; browser file picks do not expose an absolute disk path. */
	onFile: (file: File, path: string | null) => void | Promise<void>;
};

/** Picks a PDF with the browser file dialog. */
const PdfPickerInput = ({
	buttonText,
	inputLabel,
	help,
	onFile,
}: PdfPickerInputProps) => (
	<UploadInput
		buttonText={buttonText}
		inputLabel={inputLabel}
		help={help}
		accept="application/pdf,.pdf"
		onChange={(event) => {
			const file = event.target.files?.[0];
			if (file) void onFile(file, null);
			event.target.value = '';
		}}
	/>
);

export default PdfPickerInput;
