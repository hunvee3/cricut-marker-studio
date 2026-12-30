import { createTheme, type PaletteMode } from '@mui/material/styles';

const shared = {
	typography: {
		fontFamily: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
		h4: {
			fontFamily: 'Georgia, "Palatino Linotype", Palatino, serif',
			fontWeight: 600,
			letterSpacing: '-0.02em',
		},
		overline: {
			letterSpacing: '0.16em',
			fontWeight: 700,
		},
	},
	shape: { borderRadius: 10 },
	components: {
		MuiButton: {
			styleOverrides: {
				root: { textTransform: 'none' as const, fontWeight: 650, borderRadius: 10, minHeight: 40 },
				sizeSmall: { minHeight: 40, paddingLeft: 10, paddingRight: 10 },
			},
		},
		MuiIconButton: {
			styleOverrides: {
				root: { width: 40, height: 40 },
				sizeSmall: { width: 40, height: 40, padding: 8 },
			},
		},
		MuiSlider: {
			styleOverrides: {
				root: { padding: '13px 0' },
				thumb: { width: 20, height: 20 },
				rail: { height: 6 },
				track: { height: 6 },
			},
		},
	},
};

export const createAppTheme = (mode: PaletteMode) =>
	createTheme({
		...shared,
		palette: {
			mode,
			primary: { main: mode === 'dark' ? '#9ec4d4' : '#1b3a4b' },
			secondary: { main: mode === 'dark' ? '#e39a78' : '#b85c38' },
			background:
				mode === 'dark'
					? { default: '#141210', paper: '#221e1b' }
					: { default: '#efeae2', paper: '#fbf8f3' },
			text:
				mode === 'dark'
					? { primary: '#f4efe8', secondary: '#c3b8ab' }
					: { primary: '#1c1916', secondary: '#5e574e' },
			divider: mode === 'dark' ? 'rgba(244, 239, 232, 0.14)' : 'rgba(28, 25, 22, 0.12)',
		},
	});
