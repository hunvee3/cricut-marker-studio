import 'pdfjs-dist/build/pdf.worker.min.mjs';
import * as pdfjsLib from 'pdfjs-dist';
import { Box, Button, CssBaseline, Switch, Tab, Tabs, ThemeProvider, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import FavoriteBorder from '@mui/icons-material/FavoriteBorder';
import { useEffect, useMemo, useState } from 'react';
import logo from './assets/pnp-studio-logo.svg';
import { useI18n } from './i18n/useI18n';
import { useActiveTabAtom, type WorkspaceTab } from './store/atoms/projectAtoms';
import { useColorModeAtom } from './store/atoms/preferencesAtom';
import ProjectMenu from './components/molecules/ProjectMenu';
import PreferencesDialog from './components/molecules/PreferencesDialog';
import MarkersWorkspace from './components/organisms/MarkersWorkspace';
import BookletWorkspace from './components/organisms/BookletWorkspace';
import CardsWorkspace from './components/organisms/CardsWorkspace';
import { accents } from './theme/accents';
import { createAppTheme } from './theme';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
	'pdfjs-dist/build/pdf.worker.min.mjs',
	import.meta.url
).toString();

function App() {
	const [tab, setTab] = useActiveTabAtom();
	const { t, locale, setLocale } = useI18n();
	const [colorMode, setColorMode] = useColorModeAtom();
	const [preferencesOpen, setPreferencesOpen] = useState(false);
	const theme = useMemo(() => createAppTheme(colorMode), [colorMode]);

	useEffect(() => {
		document.documentElement.lang = locale;
		document.documentElement.dataset.colorMode = colorMode;
		document.title = t('appName');
	}, [colorMode, locale, t]);

	return (
		<ThemeProvider theme={theme}>
			<CssBaseline />
			<Box
				sx={{
					minHeight: '100vh',
					display: 'flex',
					flexDirection: 'column',
					background: `
						radial-gradient(1200px 480px at 8% -10%, var(--page-wash-a), transparent 55%),
						radial-gradient(900px 420px at 92% 0%, var(--page-wash-b), transparent 50%),
						radial-gradient(700px 360px at 70% 100%, var(--page-wash-c), transparent 45%),
						var(--page-bg)
					`,
					color: 'text.primary',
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
						bgcolor: 'var(--header-bg)',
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
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: 1.5,
							mb: { xs: 0.75, md: 1 },
						}}
					>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
							<Box
								component="img"
								src={logo}
								alt=""
								sx={{
									width: { xs: 40, sm: 48 },
									height: { xs: 40, sm: 48 },
									borderRadius: 1.5,
									flexShrink: 0,
								}}
							/>
							<Typography
								variant="h4"
								component="h1"
								sx={{
									color: accents.main.accent,
									fontSize: { xs: '1.35rem', sm: '2.125rem' },
									lineHeight: 1.2,
									minWidth: 0,
								}}
							>
								{t('appName')}
							</Typography>
						</Box>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
							<ToggleButtonGroup
								exclusive
								size="small"
								value={locale}
								aria-label={t('language')}
								onChange={(_, next: 'en' | 'es' | null) => {
									if (next) setLocale(next);
								}}
								sx={{
									'& .MuiToggleButton-root': {
										px: 1.25,
										minHeight: 36,
										textTransform: 'none',
										fontWeight: 700,
									},
								}}
							>
								<ToggleButton value="en" aria-label={t('languageEn')}>
									EN
								</ToggleButton>
								<ToggleButton value="es" aria-label={t('languageEs')}>
									ES
								</ToggleButton>
							</ToggleButtonGroup>
							<Tooltip title={colorMode === 'dark' ? t('lightMode') : t('darkMode')}>
								<Box sx={{ display: 'flex', alignItems: 'center' }}>
									{colorMode === 'dark' ? (
										<DarkModeOutlinedIcon fontSize="small" />
									) : (
										<LightModeOutlinedIcon fontSize="small" />
									)}
									<Switch
										checked={colorMode === 'dark'}
										onChange={(_, checked) => setColorMode(checked ? 'dark' : 'light')}
										inputProps={{
											'aria-label': colorMode === 'dark' ? t('lightMode') : t('darkMode'),
										}}
									/>
								</Box>
							</Tooltip>
						</Box>
					</Box>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
						<ProjectMenu />
						<Button
							onClick={() => setPreferencesOpen(true)}
							sx={{
								minWidth: 0,
								minHeight: 36,
								px: 1.25,
								flexShrink: 0,
								color: 'text.primary',
								'&:hover': { bgcolor: 'action.hover' },
							}}
						>
							{t('preferencesMenu')}
						</Button>
					</Box>
					<PreferencesDialog
						open={preferencesOpen}
						onClose={() => setPreferencesOpen(false)}
					/>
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
						<Tab label={t('tabCards')} value="cards" />
						<Tab label={t('tabBooklet')} value="booklet" />
						<Tab label={t('tabMarkers')} value="markers" />
					</Tabs>
				</Box>
				<Box
					component="main"
					sx={{
						p: { xs: 1.25, sm: 2, md: 3 },
						flex: 1,
						minWidth: 0,
						pb: { xs: 2, md: 3 },
						maxWidth: tab === 'cards' ? 1360 : 1180,
						width: '100%',
						mx: 'auto',
						boxSizing: 'border-box',
					}}
				>
					{tab === 'cards' ? (
						<CardsWorkspace />
					) : tab === 'booklet' ? (
						<BookletWorkspace />
					) : (
						<MarkersWorkspace />
					)}
				</Box>
				<Box component="footer" sx={{ flexShrink: 0, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 1, px: { xs: 1.5, md: 4 }, pt: 2, pb: 'calc(16px + env(safe-area-inset-bottom))', textAlign: 'center', borderTop: '1px solid', borderColor: 'divider', bgcolor: 'var(--header-bg)', '@media print': { display: 'none' } }}>
					<Typography id="donate-hint" variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>{t('donateHint')}</Typography>
					<Button component="a" href="https://link.mercadopago.com.ar/hunvee3" target="_blank" rel="noopener noreferrer" variant="outlined" color="primary" startIcon={<FavoriteBorder fontSize="small" />} aria-label={t('donateAria')} aria-describedby="donate-hint" sx={{ maxWidth: '100%', flexShrink: 0 }}>{t('donateCta')}</Button>
				</Box>
			</Box>
		</ThemeProvider>
	);
}

export default App;
