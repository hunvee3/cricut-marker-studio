import AppDialog from './AppDialog';
import { Button, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField } from '@mui/material';
import { useI18n } from '../../i18n/useI18n';
import { usePageSizeAtom, useTargetDpiAtom } from '../../store/atoms/preferencesAtom';
import type { PageSize } from '../../helpers/pageSize';
import { TARGET_DPI_OPTIONS, normalizeTargetDpi, type TargetDpi } from '../../helpers/targetDpi';
import type { MessageKey } from '../../i18n/messages';

const DPI_LABELS: Record<TargetDpi, MessageKey> = {
	150: 'targetDpi150',
	300: 'targetDpi300',
	600: 'targetDpi600',
};

type Props = {
	open: boolean;
	onClose: () => void;
};

const PreferencesDialog = ({ open, onClose }: Props) => {
	const { t } = useI18n();
	const [pageSize, setPageSize] = usePageSizeAtom();
	const [targetDpi, setTargetDpi] = useTargetDpiAtom();

	return (
		<AppDialog open={open} onClose={onClose} fullWidth maxWidth="xs">
			<DialogTitle>{t('preferencesTitle')}</DialogTitle>
			<DialogContent>
				<Stack spacing={2} sx={{ mt: 1 }}>
					<TextField
						select
						label={t('pageSizeLabel')}
						size="small"
						fullWidth
						value={pageSize}
						onChange={(e) => setPageSize(e.target.value as PageSize)}
					>
						<MenuItem value="A4">{t('pageSizeA4')}</MenuItem>
						<MenuItem value="A3">{t('pageSizeA3')}</MenuItem>
					</TextField>
					<TextField
						select
						label={t('targetDpiLabel')}
						size="small"
						fullWidth
						value={targetDpi}
						onChange={(e) => setTargetDpi(normalizeTargetDpi(e.target.value))}
						helperText={t('targetDpiHelp')}
					>
						{TARGET_DPI_OPTIONS.map((dpi) => (
							<MenuItem key={dpi} value={dpi}>
								{t(DPI_LABELS[dpi])}
							</MenuItem>
						))}
					</TextField>
				</Stack>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>{t('close')}</Button>
			</DialogActions>
		</AppDialog>
	);
};

export default PreferencesDialog;
