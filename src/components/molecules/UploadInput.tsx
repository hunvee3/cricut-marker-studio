import { Stack, Typography } from '@mui/material';
import { HelpLabel } from '../atoms/FieldWithHelp';
import UploadButton from '../atoms/UploadButton';

type UploadInputProps = {
	buttonText: string;
	inputLabel: string;
	help?: string;
	accept?: string;
	onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

const UploadInput = ({
	buttonText,
	inputLabel,
	help,
	accept,
	onChange,
}: UploadInputProps) => {
	return (
		<Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
			<Typography variant="subtitle2" component="span">
				{help ? <HelpLabel label={inputLabel} help={help} /> : inputLabel}
			</Typography>
			<UploadButton text={buttonText} accept={accept} onChange={onChange} />
		</Stack>
	);
};

export default UploadInput;
