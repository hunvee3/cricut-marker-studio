import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Box, Button, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import type { BoardFoldCrease, BoardGeometry, BoardPageSpec, BoardRect, BoardSettings } from '../../board/types';
import { useI18n } from '../../i18n/useI18n';

export type Board2DPreviewProps = {
	settings: BoardSettings;
	geometry: BoardGeometry;
	creases: BoardFoldCrease[];
	artworkUrl?: string | null;
};

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 6;
const ZOOM_STEP = 1.25;
type ViewState = { zoom: number; x: number; y: number };
const INITIAL_VIEW: ViewState = { zoom: 1, x: 0, y: 0 };
type DragState = { pointerId: number; startX: number; startY: number; startPanX: number; startPanY: number };

const clampZoom = (v: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, v));
const pos = (n: number, fallback: number) => (Number.isFinite(n) && n > 0 ? n : fallback);

const pageBounds = (page: BoardPageSpec): BoardRect | null => {
	if (page.cells.length === 0) return null;
	let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
	for (const cell of page.cells) {
		const { xMm, yMm, widthMm, heightMm } = cell.sourceRect;
		if (![xMm, yMm, widthMm, heightMm].every(Number.isFinite)) return null;
		minX = Math.min(minX, xMm); minY = Math.min(minY, yMm);
		maxX = Math.max(maxX, xMm + widthMm); maxY = Math.max(maxY, yMm + heightMm);
	}
	return { xMm: minX, yMm: minY, widthMm: Math.max(0, maxX - minX), heightMm: Math.max(0, maxY - minY) };
};

const motionOff = {
	'@media (prefers-reduced-motion: reduce)': {
		transition: 'none', animation: 'none',
		'& *, & *::before, & *::after': { transition: 'none !important', animation: 'none !important' },
	},
} as const;

export function Board2DPreview({ settings, geometry, creases, artworkUrl }: Board2DPreviewProps) {
	const { t } = useI18n();
	const theme = useTheme();
	const svgRef = useRef<SVGSVGElement | null>(null);
	const dragRef = useRef<DragState | null>(null);
	const [view, setView] = useState<ViewState>(INITIAL_VIEW);
	const [panning, setPanning] = useState(false);
	const clipId = `board-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

	const W = Math.max(1, pos(geometry.unfolded.widthMm, 1));
	const H = Math.max(1, pos(geometry.unfolded.heightMm, 1));
	const bleed = Number.isFinite(settings.bleedMm) && settings.bleedMm > 0 ? settings.bleedMm : 0;
	const padding = bleed + Math.max(W, H) * 0.04;
	const viewBoxW = W + 2 * padding;
	const viewBoxH = H + 2 * padding;
	const hasArtwork = typeof artworkUrl === 'string' && artworkUrl.length > 0;
	const dark = theme.palette.mode === 'dark';
	const valleyColor = dark ? '#4DD0E1' : '#00ACC1';
	const mountainColor = dark ? '#FFCA28' : '#F9A825';
	const badgeFont = Math.max(1, Math.min(geometry.cell.widthMm * 0.11, geometry.cell.heightMm * 0.11));
	const imageFit = settings.imageFit === 'crop' ? 'xMidYMid slice' : settings.imageFit === 'fit' ? 'xMidYMid meet' : 'none';

	const svgScale = (svg: SVGSVGElement) => {
		const ctm = svg.getScreenCTM();
		if (ctm && Number.isFinite(ctm.a) && ctm.a !== 0) return ctm.a;
		const rect = svg.getBoundingClientRect();
		const scale = Math.min(rect.width / viewBoxW, rect.height / viewBoxH);
		return Number.isFinite(scale) && scale !== 0 ? scale : 1;
	};

	const zoomAt = (px: number, py: number, nextZoom: number) => {
		setView((prev) => {
			const next = clampZoom(nextZoom);
			if (next === prev.zoom) return prev;
			return { zoom: next, x: px - (px - prev.x) * (next / prev.zoom), y: py - (py - prev.y) * (next / prev.zoom) };
		});
	};

	useEffect(() => {
		const svg = svgRef.current;
		if (!svg) return;
		const onWheel = (event: WheelEvent) => {
			event.preventDefault();
			const ctm = svg.getScreenCTM();
			if (!ctm) return;
			const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse());
			setView((prev) => {
				const next = clampZoom(prev.zoom * Math.exp(-event.deltaY * 0.0015));
				if (next === prev.zoom) return prev;
				return { zoom: next, x: p.x - (p.x - prev.x) * (next / prev.zoom), y: p.y - (p.y - prev.y) * (next / prev.zoom) };
			});
		};
		svg.addEventListener('wheel', onWheel, { passive: false });
		return () => svg.removeEventListener('wheel', onWheel);
	}, []);

	const endPan = (event: ReactPointerEvent<SVGSVGElement>) => {
		const drag = dragRef.current;
		if (!drag || drag.pointerId !== event.pointerId) return;
		dragRef.current = null;
		setPanning(false);
		try {
			if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
		} catch { /* already released */ }
	};

	const boardCx = view.x + view.zoom * (W / 2);
	const boardCy = view.y + view.zoom * (H / 2);
	const ns = { vectorEffect: 'non-scaling-stroke' as const };

	return (
		<Box sx={{ width: '100%', border: 1, borderColor: 'divider', bgcolor: 'background.default', color: 'text.primary', ...motionOff }}>
			<Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" useFlexGap spacing={1} sx={{ px: 1.5, py: 1 }}>
				<Typography variant="subtitle1">{t('boardPreview2D')}</Typography>
				<Stack direction="row" alignItems="center" flexWrap="wrap" useFlexGap spacing={0.5} role="toolbar" aria-label={t('boardPreview2D')}>
					<Tooltip title={t('boardZoomOut')}>
						<span>
							<IconButton type="button" aria-label={t('boardZoomOut')} disabled={view.zoom <= ZOOM_MIN}
								onClick={() => zoomAt(boardCx, boardCy, view.zoom / ZOOM_STEP)} sx={motionOff}>-</IconButton>
						</span>
					</Tooltip>
					<Typography variant="body2" sx={{ minWidth: 48, textAlign: 'center' }}>{Math.round(view.zoom * 100)}%</Typography>
					<Tooltip title={t('boardZoomIn')}>
						<span>
							<IconButton type="button" aria-label={t('boardZoomIn')} disabled={view.zoom >= ZOOM_MAX}
								onClick={() => zoomAt(boardCx, boardCy, view.zoom * ZOOM_STEP)} sx={motionOff}>+</IconButton>
						</span>
					</Tooltip>
					<Button type="button" size="small" aria-label={t('boardResetView')} onClick={() => setView(INITIAL_VIEW)} sx={motionOff}>
						{t('boardResetView')}
					</Button>
				</Stack>
			</Stack>

			<Box sx={{ position: 'relative', width: '100%', height: 480, overflow: 'hidden', touchAction: 'none', userSelect: 'none',
				cursor: panning ? 'grabbing' : 'grab', bgcolor: 'background.paper' }}>
				<svg ref={svgRef} width="100%" height="100%" viewBox={`${-padding} ${-padding} ${viewBoxW} ${viewBoxH}`}
					preserveAspectRatio="xMidYMid meet" role="group" aria-label={t('boardPreview2D')}
					style={{ display: 'block', width: '100%', height: '100%' }}
					onPointerDown={(event) => {
						if (event.button !== 0) return;
						event.currentTarget.setPointerCapture(event.pointerId);
						dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, startPanX: view.x, startPanY: view.y };
						setPanning(true);
					}}
					onPointerMove={(event) => {
						const drag = dragRef.current;
						if (!drag || drag.pointerId !== event.pointerId) return;
						const scale = svgScale(event.currentTarget);
						setView((prev) => ({ ...prev, x: drag.startPanX + (event.clientX - drag.startX) / scale, y: drag.startPanY + (event.clientY - drag.startY) / scale }));
					}}
					onPointerUp={endPan} onPointerCancel={endPan} onLostPointerCapture={endPan}>
					<g transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`}>
						{bleed > 0 ? (
							<rect x={-bleed} y={-bleed} width={W + 2 * bleed} height={H + 2 * bleed} fill={alpha(theme.palette.error.main, 0.25)}
								stroke={theme.palette.error.main} strokeDasharray="4 3" strokeWidth={1.5} pointerEvents="none" {...ns} />
						) : null}
						<rect x={0} y={0} width={W} height={H} fill={theme.palette.background.paper} pointerEvents="none" />
						{hasArtwork ? (
							<image href={artworkUrl} x={0} y={0} width={W} height={H} preserveAspectRatio={imageFit}
								clipPath={`url(#${clipId})`} aria-label={t('boardArtwork')} pointerEvents="none" />
						) : geometry.cells.map((cell) => (
							<rect key={cell.id} x={cell.boardRect.xMm} y={cell.boardRect.yMm} width={Math.max(0, cell.boardRect.widthMm)}
								height={Math.max(0, cell.boardRect.heightMm)} fill="none" stroke={theme.palette.text.secondary} strokeWidth={1} pointerEvents="none" {...ns} />
						))}
						<g pointerEvents="none">
							{geometry.cells.map((cell) => (
								<rect key={`g-${cell.id}`} x={cell.boardRect.xMm} y={cell.boardRect.yMm} width={Math.max(0, cell.boardRect.widthMm)}
									height={Math.max(0, cell.boardRect.heightMm)} fill="none" stroke={theme.palette.divider} strokeWidth={1} {...ns} />
							))}
						</g>
						<rect x={0} y={0} width={W} height={H} fill="none" stroke={theme.palette.text.primary} strokeDasharray="5 3"
							strokeWidth={1.5} pointerEvents="none" {...ns} />
						<g pointerEvents="none">
							{geometry.pages.map((page) => {
								const b = pageBounds(page);
								if (!b) return null;
								return (
									<rect key={`p-${page.pageIndex}`} x={b.xMm} y={b.yMm} width={b.widthMm} height={b.heightMm}
										fill={alpha(theme.palette.primary.main, page.pageIndex % 2 === 0 ? 0.04 : 0.1)}
										stroke={theme.palette.primary.main} strokeDasharray="6 3"
										strokeWidth={page.mode === 'joined-pair' ? 2 : 1.25} {...ns} />
								);
							})}
						</g>
						<g pointerEvents="none">
							{creases.map((crease) => {
								const valley = crease.kind === 'valley';
								return (
									<line key={crease.id} x1={crease.x1Mm} y1={crease.y1Mm} x2={crease.x2Mm} y2={crease.y2Mm}
										stroke={valley ? valleyColor : mountainColor} strokeWidth={2}
										strokeDasharray={valley ? '6 3' : '10 3 2 3'} {...ns}>
										<title>{valley ? t('boardLegendValley') : t('boardLegendMountain')}</title>
									</line>
								);
							})}
						</g>
						<g pointerEvents="none">
							{geometry.pages.map((page) => {
								const b = pageBounds(page);
								if (!b) return null;
								const label = t('boardPageBadge', { page: page.pageIndex + 1 });
								const bw = label.length * badgeFont * 0.62 + badgeFont;
								const bh = badgeFont * 1.6;
								const bx = b.xMm + b.widthMm / 2 - bw / 2;
								const by = b.yMm + Math.min(badgeFont * 0.45, Math.max(0, b.heightMm - bh));
								const mode = page.mode === 'joined-pair' ? t('boardModeJoinedPair') : t('boardModeSingleCell');
								return (
									<g key={`b-${page.pageIndex}`}>
										<title>{`${label} ${mode}`}</title>
										<rect x={bx} y={by} width={bw} height={bh} rx={bh / 4} fill={theme.palette.background.paper}
											fillOpacity={0.92} stroke={theme.palette.primary.main} strokeWidth={1} {...ns} />
										<text x={bx + bw / 2} y={by + bh / 2} textAnchor="middle" dominantBaseline="middle"
											fill={theme.palette.text.primary} fontSize={badgeFont}>{label}</text>
									</g>
								);
							})}
						</g>
					</g>
					<defs>
						<clipPath id={clipId}><rect x={0} y={0} width={W} height={H} /></clipPath>
					</defs>
				</svg>
				{hasArtwork ? null : (
					<Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', px: 2 }}>
						<Typography variant="body2" sx={{ bgcolor: 'background.paper', color: 'text.primary', px: 1.5, py: 1, border: 1, borderColor: 'divider', textAlign: 'center' }}>
							{t('boardPreviewEmptyHint')}
						</Typography>
					</Box>
				)}
			</Box>

			<Stack direction="row" flexWrap="wrap" useFlexGap spacing={1.5} sx={{ px: 1.5, py: 1 }}>
				{[
					{ color: valleyColor, label: t('boardLegendValley') },
					{ color: mountainColor, label: t('boardLegendMountain') },
					{ color: theme.palette.error.main, label: t('boardLegendBleed') },
				].map((item) => (
					<Stack key={item.label} direction="row" alignItems="center" spacing={0.75}>
						<Box sx={{ width: 22, height: 0, borderTop: `2px dashed ${item.color}` }} />
						<Typography variant="caption" color="text.secondary">{item.label}</Typography>
					</Stack>
				))}
			</Stack>
		</Box>
	);
}

export default Board2DPreview;
