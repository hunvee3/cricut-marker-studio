import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { useBookletSourcePdfAtom } from '../../store/atoms/bookletSourcePdfAtom';
import { useBookletContentHeightMmAtom } from '../../store/atoms/bookletContentHeightMmAtom';
import { useBookletGapMmAtom } from '../../store/atoms/bookletGapMmAtom';
import { computeBookletLayout } from '../../helpers/computeBookletLayout';
import { usePageSizeAtom } from '../../store/atoms/preferencesAtom';
import {
	buildBookletImposition,
	slotsForSheetSide,
} from '../../helpers/bookletImposition';
import { renderPdfPage } from '../../helpers/renderPdfPage';
import {
	makeEdgeBleedStrips,
	type EdgeBleedStrips,
} from '../../helpers/makeEdgeBleedStrips';
import {
	CUTTING_CROSS_ARM_PT,
	CUTTING_CROSS_CSS,
	CUTTING_CROSS_GAP_PT,
	CUTTING_CROSS_STROKE_PT,
} from '../../helpers/bookletMarks';
import { useElementWidth } from '../../hooks/useElementWidth';
import { useI18n } from '../../i18n/useI18n';
import type { MessageKey } from '../../i18n/messages';

/** MUI `sx` treats bare numbers as theme spacing — always pass CSS pixels as strings. */
const px = (n: number) => `${n}px`;

type PageLayer = {
	pageNumber: number;
	strips: EdgeBleedStrips;
};

const BookletSheetPreview = () => {
	const { t } = useI18n();
	const [source] = useBookletSourcePdfAtom();
	const [contentHeightMm] = useBookletContentHeightMmAtom();
	const [gapMm] = useBookletGapMmAtom();
	const [pageSize] = usePageSizeAtom();
	const viewportRef = useRef<HTMLDivElement>(null);
	const [leftLayer, setLeftLayer] = useState<PageLayer | null>(null);
	const [rightLayer, setRightLayer] = useState<PageLayer | null>(null);
	const [statusKey, setStatusKey] = useState<MessageKey | ''>('uploadBookletPdf');
	const [errorKey, setErrorKey] = useState<MessageKey | null>(null);

	const layout = useMemo(() => {
		if (!source) return null;
		return computeBookletLayout({
			contentHeightMm,
			gapMm,
			sourcePageWidthPt: source.pageWidthPt,
			sourcePageHeightPt: source.pageHeightPt,
			pageSize,
		});
	}, [source, contentHeightMm, gapMm, pageSize]);

	const viewportWidth = useElementWidth(viewportRef, Boolean(source && layout));

	const sheetSlots = useMemo(() => {
		if (!source) return null;
		const { slots } = buildBookletImposition(source.pageCount);
		return slotsForSheetSide(slots, 0, 'front');
	}, [source]);

	useEffect(() => {
		let cancelled = false;

		const load = async () => {
			setErrorKey(null);
			if (!source?.file || !sheetSlots) {
				setLeftLayer(null);
				setRightLayer(null);
				setStatusKey('uploadBookletPdf');
				return;
			}

			setStatusKey('renderingSheetPreview');
			try {
				const leftNum = sheetSlots.left.sourcePageNumber;
				const rightNum = sheetSlots.right.sourcePageNumber;

				const [leftRendered, rightRendered] = await Promise.all([
					leftNum != null
						? renderPdfPage(source.file, leftNum - 1)
						: Promise.resolve(null),
					rightNum != null
						? renderPdfPage(source.file, rightNum - 1)
						: Promise.resolve(null),
				]);
				if (cancelled) return;

				setLeftLayer(
					leftRendered && leftNum != null
						? {
								pageNumber: leftNum,
								strips: makeEdgeBleedStrips(leftRendered.canvas, {
									left: true,
									top: true,
									bottom: true,
								}),
							}
						: null
				);
				setRightLayer(
					rightRendered && rightNum != null
						? {
								pageNumber: rightNum,
								strips: makeEdgeBleedStrips(rightRendered.canvas, {
									right: true,
									top: true,
									bottom: true,
								}),
							}
						: null
				);
				setStatusKey('');
			} catch (e) {
				if (cancelled) return;
				console.error(e);
				setLeftLayer(null);
				setRightLayer(null);
				setErrorKey('failedSheetPreview');
				setStatusKey('previewUnavailable');
			}
		};

		void load();
		return () => {
			cancelled = true;
		};
	}, [source?.file, sheetSlots]);

	if (!source || !layout) {
		return (
			<Box
				ref={viewportRef}
				sx={{
					flex: 1,
					minHeight: { xs: 220, md: 280 },
					width: '100%',
					display: 'grid',
					placeItems: 'center',
					borderRadius: 1,
					border: '1px dashed',
					borderColor: 'divider',
					bgcolor: 'rgba(27, 58, 75, 0.03)',
					px: 2,
				}}
			>
				<Typography variant="body2" color="text.secondary" textAlign="center">
					{statusKey ? t(statusKey) : ''}
				</Typography>
			</Box>
		);
	}

	const available = Math.max(120, viewportWidth);
	const scale = Math.min(1, available / layout.sheetWidthPt);
	const cssW = layout.sheetWidthPt * scale;
	const cssH = layout.sheetHeightPt * scale;
	const bleedCss = layout.bleedPt * scale;
	const armCss = CUTTING_CROSS_ARM_PT * scale;
	const gapCss = CUTTING_CROSS_GAP_PT * scale;
	const strokeCss = Math.max(1, CUTTING_CROSS_STROKE_PT * scale);

	const toCss = (pt: number) => pt * scale;
	const pdfYToCssTop = (yPt: number, hPt: number) =>
		(layout.sheetHeightPt - yPt - hPt) * scale;

	const left = layout.leftRect;
	const right = layout.rightRect;
	const trim = layout.trimRect;

	const cross = (cx: number, cy: number, ox: number, oy: number) => {
		const hx = ox >= 0 ? cx + gapCss : cx - gapCss - armCss;
		const vy = oy >= 0 ? cy + gapCss : cy - gapCss - armCss;
		const half = strokeCss / 2;
		return (
			<>
				<Box
					sx={{
						position: 'absolute',
						left: px(hx),
						top: px(cy - half),
						width: px(armCss),
						height: px(strokeCss),
						bgcolor: CUTTING_CROSS_CSS,
						pointerEvents: 'none',
					}}
				/>
				<Box
					sx={{
						position: 'absolute',
						left: px(cx - half),
						top: px(vy),
						width: px(strokeCss),
						height: px(armCss),
						bgcolor: CUTTING_CROSS_CSS,
						pointerEvents: 'none',
					}}
				/>
			</>
		);
	};

	const stretchStrip = (
		src: string | undefined,
		box: { left: number; top: number; width: number; height: number }
	) => {
		if (!src || box.width <= 0 || box.height <= 0) return null;
		return (
			<Box
				component="img"
				src={src}
				alt=""
				sx={{
					position: 'absolute',
					left: px(box.left),
					top: px(box.top),
					width: px(box.width),
					height: px(box.height),
					objectFit: 'fill',
					display: 'block',
					pointerEvents: 'none',
					userSelect: 'none',
				}}
			/>
		);
	};

	const pageBox = (
		rect: typeof left,
		layer: PageLayer | null,
		outer: { left?: boolean; right?: boolean }
	) => {
		const top = pdfYToCssTop(rect.y, rect.h);
		const leftCss = toCss(rect.x);
		const wCss = toCss(rect.w);
		const hCss = toCss(rect.h);
		const strips = layer?.strips;

		return (
			<>
				{outer.left &&
					stretchStrip(strips?.left, {
						left: leftCss - bleedCss,
						top,
						width: bleedCss,
						height: hCss,
					})}
				{outer.right &&
					stretchStrip(strips?.right, {
						left: leftCss + wCss,
						top,
						width: bleedCss,
						height: hCss,
					})}
				{stretchStrip(strips?.top, {
					left: leftCss,
					top: top - bleedCss,
					width: wCss,
					height: bleedCss,
				})}
				{stretchStrip(strips?.bottom, {
					left: leftCss,
					top: top + hCss,
					width: wCss,
					height: bleedCss,
				})}
				{outer.left &&
					stretchStrip(strips?.topLeft, {
						left: leftCss - bleedCss,
						top: top - bleedCss,
						width: bleedCss,
						height: bleedCss,
					})}
				{outer.right &&
					stretchStrip(strips?.topRight, {
						left: leftCss + wCss,
						top: top - bleedCss,
						width: bleedCss,
						height: bleedCss,
					})}
				{outer.left &&
					stretchStrip(strips?.bottomLeft, {
						left: leftCss - bleedCss,
						top: top + hCss,
						width: bleedCss,
						height: bleedCss,
					})}
				{outer.right &&
					stretchStrip(strips?.bottomRight, {
						left: leftCss + wCss,
						top: top + hCss,
						width: bleedCss,
						height: bleedCss,
					})}
				<Box
					sx={{
						position: 'absolute',
						left: px(leftCss),
						top: px(top),
						width: px(wCss),
						height: px(hCss),
						bgcolor: layer ? 'transparent' : 'rgba(28, 25, 22, 0.04)',
						overflow: 'hidden',
						boxSizing: 'border-box',
					}}
				>
					{layer ? (
						<Box
							component="img"
							src={layer.strips.page}
							alt={t('pageAlt', { n: layer.pageNumber })}
							sx={{
								width: '100%',
								height: '100%',
								objectFit: 'fill',
								display: 'block',
							}}
						/>
					) : (
						<Box sx={{ height: '100%', display: 'grid', placeItems: 'center' }}>
							<Typography variant="caption" color="text.secondary">
								{t('blankPage')}
							</Typography>
						</Box>
					)}
				</Box>
			</>
		);
	};

	const trimTop = pdfYToCssTop(trim.y, trim.h);
	const trimLeft = toCss(trim.x);
	const trimRight = toCss(trim.x + trim.w);
	const trimBottom = pdfYToCssTop(trim.y, 0);

	return (
		<Box
			sx={{
				flex: 1,
				minHeight: 0,
				width: '100%',
				display: 'flex',
				flexDirection: 'column',
				gap: 1,
			}}
		>
			{errorKey && (
				<Typography variant="body2" color="error">
					{t(errorKey)}
				</Typography>
			)}
			<Box
				ref={viewportRef}
				sx={{
					flex: 1,
					minHeight: { xs: 220, md: 0 },
					width: '100%',
					overflow: 'auto',
					WebkitOverflowScrolling: 'touch',
					display: 'flex',
					justifyContent: 'center',
					alignItems: 'flex-start',
					py: 1,
				}}
			>
				<Box
					sx={{
						position: 'relative',
						width: px(cssW),
						height: px(cssH),
						flexShrink: 0,
						bgcolor: '#fff',
						border: '1px solid',
						borderColor: 'divider',
						boxShadow: '0 8px 24px rgba(28, 25, 22, 0.08)',
					}}
				>
					{pageBox(left, leftLayer, { left: true })}
					{pageBox(right, rightLayer, { right: true })}
					{layout.gapPt > 0.5 && (
						<Box
							sx={{
								position: 'absolute',
								left: px(toCss(left.x + left.w)),
								top: px(pdfYToCssTop(left.y, left.h)),
								width: px(toCss(layout.gapPt)),
								height: px(toCss(left.h)),
								bgcolor: 'rgba(47, 111, 94, 0.08)',
								pointerEvents: 'none',
							}}
						/>
					)}
					{cross(trimLeft, trimTop, -1, -1)}
					{cross(trimRight, trimTop, 1, -1)}
					{cross(trimLeft, trimBottom, -1, 1)}
					{cross(trimRight, trimBottom, 1, 1)}
				</Box>
			</Box>
		</Box>
	);
};

export default BookletSheetPreview;
