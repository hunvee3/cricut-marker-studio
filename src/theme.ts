import { createTheme } from '@mui/material/styles';

const theme = createTheme({
	palette: {
		primary: { main: '#1b3a4b', contrastText: '#f7f4ee' },
		secondary: { main: '#b85c38' },
		background: { default: '#efeae2', paper: '#fbf8f3' },
		text: { primary: '#1c1916', secondary: '#5e574e' },
		divider: 'rgba(28, 25, 22, 0.12)',
	},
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
				root: { textTransform: 'none', fontWeight: 650, borderRadius: 10 },
			},
		},
	},
});


export default theme;
