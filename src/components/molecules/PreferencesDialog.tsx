import {
	Button,
	DialogActions,
	DialogContent,
	DialogTitle,
	MenuItem,
	TextField,
} from '@mui/material';
import { useI18n } from '../../i18n/useI18n';
import { usePageSizeAtom } from '../../store/atoms/preferencesAtom';
import type { PageSize } from '../../helpers/pageSize';
import AppDialog from './AppDialog';

type Props = {
	open: boolean;
	onClose: () => void;
};

const PreferencesDialog = ({ open, onClose }: Props) => {
	const { t } = useI18n();
	const [pageSize, setPageSize] = usePageSizeAtom();

	return (
		<AppDialog open={open} onClose={onClose} fullWidth maxWidth="xs">
			<DialogTitle>{t('preferencesTitle')}</DialogTitle>
			<DialogContent>
				<TextField
					select
					label={t('pageSizeLabel')}
					size="small"
					fullWidth
					value={pageSize}
					onChange={(e) => setPageSize(e.target.value as PageSize)}
					sx={{ mt: 1 }}
				>
					<MenuItem value="A4">{t('pageSizeA4')}</MenuItem>
					<MenuItem value="A3">{t('pageSizeA3')}</MenuItem>
				</TextField>
			</DialogContent>
			<DialogActions>
				<Button onClick={onClose}>{t('close')}</Button>
			</DialogActions>
		</AppDialog>
	);
};

export default PreferencesDialog;
