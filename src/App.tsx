import 'pdfjs-dist/build/pdf.worker.min.mjs';
import * as pdfjsLib from 'pdfjs-dist';
import { Paper, Grid } from '@mui/material';
import PDFPreview from './components/molecules/PDFPreview';
import { useMainPDFAtom } from './store/atoms/mainPDFAtom';
import Settings from './components/organisms/Settings';
import { useOutputPDFAtom } from './store/atoms/outputPDFAtom';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
	'pdfjs-dist/build/pdf.worker.min.mjs',
	import.meta.url
).toString();

function App() {
	const [pdf] = useMainPDFAtom();
	const [output] = useOutputPDFAtom();
	return (
		<Paper style={{ padding: '2rem', width: '80vw', margin: '2rem auto', backgroundColor:"#cdcdcd" }}>
			<Grid container spacing={2} justifyContent="center">
				<Grid size={6}>
					<Settings/>
				</Grid>
				<Grid size={6}>
					<PDFPreview pdfUrl={output||pdf?.url} />
				</Grid>
			</Grid>
		</Paper>
	);
}

export default App;
