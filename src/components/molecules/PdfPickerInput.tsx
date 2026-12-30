import { Alert, Stack, Typography } from '@mui/material';
import { HelpLabel } from '../atoms/FieldWithHelp';
import { useEffect, useState } from 'react';
import UploadButton from '../atoms/UploadButton';
import LocalFileDialog from './LocalFileDialog';
import UploadInput from './UploadInput';
import { pingLocalFs, readLocalPdf } from '../../helpers/localFsApi';
import { useI18n } from '../../i18n/useI18n';

type PdfPickerInputProps = {
	buttonText: string;
	inputLabel: string;
	help?: string;
	/** `path` is the absolute filesystem path, or null when only a browser File is available. */
	onFile: (file: File, path: string | null) => void | Promise<void>;
};

/**
 * Picks a PDF through the in-app file browser (real absolute path) when the
 * local file service is available; otherwise falls back to a native file input.
 */
const PdfPickerInput = ({
	buttonText,
	inputLabel,
	help,
	onFile,
}: PdfPickerInputProps) => {
	const { t } = useI18n();
	const [localAvailable, setLocalAvailable] = useState<boolean | null>(null);
	const [open, setOpen] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;
		void pingLocalFs().then((info) => {
			if (!cancelled) setLocalAvailable(Boolean(info));
		});
		return () => {
			cancelled = true;
		};
	}, []);

	const handlePath = async (path: string) => {
		setOpen(false);
		setError(null);
		try {
			const file = await readLocalPdf(path);
			await onFile(file, path);
		} catch (err) {
			setError(err instanceof Error ? err.message : t('couldNotLoadThatPdf'));
		}
	};

	if (!localAvailable) {
		return (
			<UploadInput
				buttonText={buttonText}
				inputLabel={inputLabel}
				help={help}
				onChange={(event) => {
					const file = event.target.files?.[0];
					if (file) void onFile(file, null);
					event.target.value = '';
				}}
			/>
		);
	}

	return (
		<>
			<Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
				<Typography variant="subtitle2" component="span">
					{help ? <HelpLabel label={inputLabel} help={help} /> : inputLabel}
				</Typography>
				<UploadButton text={buttonText} onClick={() => setOpen(true)} />
			</Stack>
			{error && (
				<Alert severity="error" sx={{ mt: 1.25 }}>
					{error}
				</Alert>
			)}
			<LocalFileDialog
				open={open}
				mode="pdf"
				onClose={() => setOpen(false)}
				onSelect={(p) => void handlePath(p)}
			/>
		</>
	);
};

export default PdfPickerInput;
