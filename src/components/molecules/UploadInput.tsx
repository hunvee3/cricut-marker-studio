import { Grid, InputLabel } from '@mui/material';
import UploadButton from '../atoms/UploadButton';
type UploadInputProps = {
  buttonText: string;
  inputLabel: string;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
};
const UploadInput = ({buttonText, inputLabel, onChange}:UploadInputProps) => {
	return (
		<Grid container spacing={1} alignItems="center">
			<InputLabel>{inputLabel}</InputLabel>
			<UploadButton text={buttonText} onChange={onChange}/>
		</Grid>
	);
};

export default UploadInput;
