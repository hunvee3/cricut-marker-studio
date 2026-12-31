import { styled } from '@mui/material/styles';
import Button from '@mui/material/Button';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';

const VisuallyHiddenInput = styled('input')({
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  height: 1,
  overflow: 'hidden',
  position: 'absolute',
  bottom: 0,
  left: 0,
  whiteSpace: 'nowrap',
  width: 1,
});

type UploadButtonProps = {
  text: string;
  accept?: string;
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
};

export default function UploadButton({text, accept, onChange}: UploadButtonProps) {
  return (
    <Button
      component="label"
      role={undefined}
      variant="outlined"
      color="primary"
      size="small"
      tabIndex={-1}
      startIcon={<CloudUploadIcon />}
    >
      {text}
      <VisuallyHiddenInput
        type="file"
        accept={accept}
        onChange={onChange}
      />
    </Button>
  );
}
