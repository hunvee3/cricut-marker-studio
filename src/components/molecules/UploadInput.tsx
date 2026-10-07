import { Stack, Typography } from '@mui/material';
import UploadButton from '../atoms/UploadButton';

type UploadInputProps = {
	buttonText: string;
	inputLabel: string;
	onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

const UploadInput = ({ buttonText, inputLabel, onChange }: UploadInputProps) => {
	return (
		<Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
			<Typography variant="subtitle2" component="span">
				{inputLabel}
			</Typography>
			<UploadButton text={buttonText} onChange={onChange} />
		</Stack>
	);
};

export default UploadInput;
