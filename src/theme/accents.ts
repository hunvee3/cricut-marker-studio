/** Shared UI accents. Values follow the active light or dark theme. */
export const accents = {
	main: { accent: 'var(--accent-main)', soft: 'var(--accent-main-soft)' },
	marker: { accent: 'var(--accent-marker)', soft: 'var(--accent-marker-soft)' },
	cut: { accent: 'var(--accent-cut)', soft: 'var(--accent-cut-soft)' },
	printerOdd: { accent: 'var(--accent-main)', soft: 'var(--accent-main-soft)' },
	printerEven: { accent: 'var(--accent-cut)', soft: 'var(--accent-cut-soft)' },
	preview: { accent: 'var(--accent-main)', soft: 'var(--accent-preview-soft)' },
	generate: { accent: 'var(--accent-cut)', soft: 'var(--accent-generate-soft)' },
} as const;

export type AccentTone = { accent: string; soft: string };

/** Soft diagonal wash used on cards and modal papers. */
export const cardSurfaceSx = (tone: AccentTone) => ({
	bgcolor: 'background.paper',
	backgroundImage: `linear-gradient(135deg, ${tone.soft} 0%, transparent 58%)`,
});

export const sectionCardSx = (tone: AccentTone) => ({
	p: { xs: 1.5, md: 2 },
	borderRadius: 1,
	border: '1px solid',
	borderColor: 'divider',
	...cardSurfaceSx(tone),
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
