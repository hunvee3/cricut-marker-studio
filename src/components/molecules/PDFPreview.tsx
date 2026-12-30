import { useI18n } from '../../i18n/useI18n';

/**
 * Legacy static iframe PDF preview.
 * Alignment uses OverlayPreview; final review opens in a new browser tab after Generate.
 */
const PDFPreview = ({ pdfUrl }: { pdfUrl?: string }) => {
	const { t } = useI18n();
	if (!pdfUrl) {
		return <div>{t('noPdfUploaded')}</div>;
	}

	return (
		<iframe src={pdfUrl} width="100%" height="600" title={t('pdfPreview')} />
	);
};

export default PDFPreview;
