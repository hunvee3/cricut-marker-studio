/**
 * Legacy static iframe PDF preview.
 * Alignment uses OverlayPreview; final review opens in a new browser tab after Generate.
 */
const PDFPreview = ({ pdfUrl }: { pdfUrl?: string }) => {
	if (!pdfUrl) {
		return <div>No PDF uploaded</div>;
	}

	return (
		<iframe src={pdfUrl} width="100%" height="600" title="PDF Preview" />
	);
};

export default PDFPreview;
