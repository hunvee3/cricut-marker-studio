/** Shared UI accents for section cards across the app. */
export const accents = {
	main: { accent: '#1b3a4b', soft: 'rgba(27, 58, 75, 0.09)' },
	marker: { accent: '#2f6f5e', soft: 'rgba(47, 111, 94, 0.1)' },
	cut: { accent: '#b85c38', soft: 'rgba(184, 92, 56, 0.1)' },
	printerOdd: { accent: '#1b3a4b', soft: 'rgba(27, 58, 75, 0.08)' },
	printerEven: { accent: '#b85c38', soft: 'rgba(184, 92, 56, 0.1)' },
	preview: { accent: '#1b3a4b', soft: 'rgba(27, 58, 75, 0.06)' },
	generate: { accent: '#b85c38', soft: 'rgba(184, 92, 56, 0.12)' },
} as const;

export type AccentTone = { accent: string; soft: string };

export const sectionCardSx = (tone: AccentTone) => ({
	p: { xs: 1.5, md: 2 },
	borderRadius: 1,
	border: '1px solid',
	borderColor: 'divider',
	bgcolor: 'background.paper',
	backgroundImage: `linear-gradient(135deg, ${tone.soft} 0%, transparent 58%)`,
	position: 'relative' as const,
	overflow: 'visible',
	'&::before': {
		content: '""',
		position: 'absolute',
		left: 0,
		top: 0,
		bottom: 0,
		width: 4,
		bgcolor: tone.accent,
	},
});
