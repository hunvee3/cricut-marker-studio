import 'pdfjs-dist/build/pdf.worker.min.mjs';
import * as pdfjsLib from 'pdfjs-dist';
import { Box, Tab, Tabs, Typography } from '@mui/material';
import { useActiveTabAtom, type WorkspaceTab } from './store/atoms/projectAtoms';
import ProjectMenu from './components/molecules/ProjectMenu';
import MarkersWorkspace from './components/organisms/MarkersWorkspace';
import BookletWorkspace from './components/organisms/BookletWorkspace';
import CardsWorkspace from './components/organisms/CardsWorkspace';
import { accents } from './theme/accents';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
	'pdfjs-dist/build/pdf.worker.min.mjs',
	import.meta.url
).toString();

function App() {
	const [tab, setTab] = useActiveTabAtom();

	return (
		<Box
			sx={{
				minHeight: '100vh',
				background: `
					radial-gradient(1200px 480px at 8% -10%, rgba(184, 92, 56, 0.16), transparent 55%),
					radial-gradient(900px 420px at 92% 0%, rgba(27, 58, 75, 0.14), transparent 50%),
					radial-gradient(700px 360px at 70% 100%, rgba(47, 111, 94, 0.1), transparent 45%),
					#efeae2
				`,
			}}
		>
			<Box
				component="header"
				sx={{
					px: { xs: 1.5, md: 4 },
					pt: { xs: 1.75, md: 2.5 },
					pb: 0,
					borderBottom: '1px solid',
					borderColor: 'divider',
					bgcolor: 'rgba(251, 248, 243, 0.88)',
					backdropFilter: 'blur(8px)',
					position: 'relative',
					overflow: 'hidden',
					'&::before': {
						content: '""',
						position: 'absolute',
						left: 0,
						right: 0,
						top: 0,
						height: 4,
						background: `linear-gradient(90deg, ${accents.main.accent}, ${accents.marker.accent} 45%, ${accents.cut.accent})`,
					},
				}}
			>
				<Typography
					variant="h4"
					component="h1"
					sx={{
						color: accents.main.accent,
						mb: { xs: 1, md: 1.5 },
						fontSize: { xs: '1.35rem', sm: '2.125rem' },
						lineHeight: 1.2,
					}}
				>
					Cricut Marker Studio
				</Typography>
				<Box sx={{ mb: 1 }}><ProjectMenu /></Box>
				<Tabs
					value={tab}
					onChange={(_, next: WorkspaceTab) => setTab(next)}
					variant="scrollable"
					allowScrollButtonsMobile
					sx={{
						minHeight: 42,
						'& .MuiTabs-indicator': {
							height: 3,
							borderRadius: '3px 3px 0 0',
							bgcolor: accents.main.accent,
						},
						'& .MuiTab-root': {
							textTransform: 'none',
							fontWeight: 650,
							minHeight: 42,
							px: { xs: 1.5, sm: 2 },
							color: 'text.secondary',
							'&.Mui-selected': { color: accents.main.accent },
						},
					}}
				>
					<Tab label="Markers" value="markers" />
					<Tab label="Booklet" value="booklet" />
					<Tab label="Cards" value="cards" />
				</Tabs>
			</Box>
			<Box
				sx={{
					p: { xs: 1.25, sm: 2, md: 3 },
					pb: { xs: 2, md: 3 },
					maxWidth: 1180,
					width: '100%',
					mx: 'auto',
					boxSizing: 'border-box',
				}}
			>
				{tab === 'markers' ? (
					<MarkersWorkspace />
				) : tab === 'booklet' ? (
					<BookletWorkspace />
				) : (
					<CardsWorkspace />
				)}
			</Box>
		</Box>
	);
}

export default App;
