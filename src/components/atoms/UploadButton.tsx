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
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  /** When set, renders a plain button (used to open the in-app file browser). */
  onClick?: () => void;
};

export default function UploadButton({text, onChange, onClick}: UploadButtonProps) {
  if (onClick) {
    return (
      <Button
        variant="outlined"
        color="primary"
        size="small"
        startIcon={<CloudUploadIcon />}
        onClick={onClick}
      >
        {text}
      </Button>
    );
  }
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
        onChange={onChange}
        multiple
      />
    </Button>
  );
}
