import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { useMainPDFAtom } from '../../store/atoms/mainPDFAtom';
import { useMarkerPDFAtom } from '../../store/atoms/markerPDFAtom';
import { useOffsetAtom } from '../../store/atoms/offsetAtom';
import { useEnableCutAtom } from '../../store/atoms/enableCutAtom';
import { useCutRegionsAtom } from '../../store/atoms/cutRegionsAtom';
import { renderPdfPage } from '../../helpers/renderPdfPage';
import { computeMarkerPreviewOffsetPts } from '../../helpers/markerPreviewPosition';
import { cssRectToPdfCutRect } from '../../helpers/cssRectToPdfCutRect';
import { pdfCutRectToCssBox } from '../../helpers/pdfCutRectToCssBox';
import { useElementWidth } from '../../hooks/useElementWidth';

type Layer = {
	src: string;
	widthPts: number;
	heightPts: number;
};

type DraftCss = {
	left: number;
	top: number;
	width: number;
	height: number;
};

const MAX_PREVIEW_WIDTH = 520;
const px = (n: number) => `${n}px`;

const GUIDE_SX = {
	position: 'absolute' as const,
	border: '1.5px solid rgba(220, 40, 40, 0.95)',
	backgroundColor: 'rgba(220, 40, 40, 0.25)',
	pointerEvents: 'none' as const,
	boxSizing: 'border-box' as const,
};

const OverlayPreview = () => {
	const [mainPdf] = useMainPDFAtom();
	const [markerPdf] = useMarkerPDFAtom();
	const [delta, setDelta] = useOffsetAtom();
	const [enableCut] = useEnableCutAtom();
	const [cutRegions, setCutRegions] = useCutRegionsAtom();
	const viewportRef = useRef<HTMLDivElement>(null);
	const containerRef = useRef<HTMLDivElement>(null);
	const [mainLayer, setMainLayer] = useState<Layer | null>(null);
	const [markerLayer, setMarkerLayer] = useState<Layer | null>(null);
	const viewportWidth = useElementWidth(
		viewportRef,
		Boolean(mainLayer && markerLayer)
	);
	const [status, setStatus] = useState<string>('Upload main and marker PDFs');
	const [error, setError] = useState<string | null>(null);
	const [draft, setDraft] = useState<DraftCss | null>(null);
	const dragOrigin = useRef<{ x: number; y: number } | null>(null);

	useEffect(() => {
		let cancelled = false;

		const load = async () => {
			setError(null);
			if (!mainPdf?.file && !markerPdf?.file) {
				setMainLayer(null);
				setMarkerLayer(null);
				setStatus('Upload main and marker PDFs');
				return;
			}
			if (!mainPdf?.file || !markerPdf?.file) {
				setMainLayer(null);
				setMarkerLayer(null);
				setStatus('Upload both PDFs to see the overlay preview');
				return;
			}

			setStatus('Rendering preview…');
			try {
				const [mainRendered, markerRendered] = await Promise.all([
					renderPdfPage(mainPdf.file, 0),
					renderPdfPage(markerPdf.file, 0),
				]);
				if (cancelled) return;
				setMainLayer({
					src: mainRendered.canvas.toDataURL('image/png'),
					widthPts: mainRendered.widthPts,
					heightPts: mainRendered.heightPts,
				});
				setMarkerLayer({
					src: markerRendered.canvas.toDataURL('image/png'),
					widthPts: markerRendered.widthPts,
					heightPts: markerRendered.heightPts,
				});
				setStatus('');
			} catch (e) {
				if (cancelled) return;
				console.error(e);
				setMainLayer(null);
				setMarkerLayer(null);
				setError('Failed to render overlay preview');
				setStatus('Preview unavailable');
			}
		};

		void load();
		return () => {
			cancelled = true;
		};
	}, [mainPdf?.file, markerPdf?.file]);

	const displayScale = useMemo(() => {
		if (!mainLayer) return 1;
		const available = Math.max(120, Math.min(MAX_PREVIEW_WIDTH, viewportWidth));
		return Math.min(1, available / mainLayer.widthPts);
	}, [mainLayer, viewportWidth]);

	const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
		if (!mainLayer || !markerLayer) return;

		let next = delta;
		switch (event.key) {
			case 'ArrowRight':
				next = { ...delta, x: delta.x + 1 };
				break;
			case 'ArrowLeft':
				next = { ...delta, x: delta.x - 1 };
				break;
			case 'ArrowUp':
				next = { ...delta, y: delta.y + 1 };
				break;
			case 'ArrowDown':
				next = { ...delta, y: delta.y - 1 };
				break;
			default:
				return;
		}
		event.preventDefault();
		setDelta(next);
	};

	const stagePoint = (clientX: number, clientY: number) => {
		const el = containerRef.current;
		if (!el) return { x: 0, y: 0 };
		const rect = el.getBoundingClientRect();
		return {
			x: clientX - rect.left,
			y: clientY - rect.top,
		};
	};

	const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
		containerRef.current?.focus();
		if (!enableCut || !mainLayer || !markerLayer) return;
		event.preventDefault();
		const pt = stagePoint(event.clientX, event.clientY);
		dragOrigin.current = pt;
		setDraft({ left: pt.x, top: pt.y, width: 0, height: 0 });
		event.currentTarget.setPointerCapture(event.pointerId);
	};

	const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
		if (!enableCut || !dragOrigin.current) return;
		const pt = stagePoint(event.clientX, event.clientY);
		const ox = dragOrigin.current.x;
		const oy = dragOrigin.current.y;
		setDraft({
			left: Math.min(ox, pt.x),
			top: Math.min(oy, pt.y),
			width: Math.abs(pt.x - ox),
			height: Math.abs(pt.y - oy),
		});
	};

	const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
		if (!enableCut || !dragOrigin.current || !mainLayer) {
			dragOrigin.current = null;
			setDraft(null);
			return;
		}
		const pt = stagePoint(event.clientX, event.clientY);
		const ox = dragOrigin.current.x;
		const oy = dragOrigin.current.y;
		const css = {
			left: Math.min(ox, pt.x),
			top: Math.min(oy, pt.y),
			width: Math.abs(pt.x - ox),
			height: Math.abs(pt.y - oy),
		};
		dragOrigin.current = null;
		setDraft(null);

		const cut = cssRectToPdfCutRect(
			css,
			displayScale,
			mainLayer.widthPts,
			mainLayer.heightPts,
			crypto.randomUUID()
		);
		if (cut) {
			setCutRegions((prev) => [...prev, cut]);
		}

		try {
			event.currentTarget.releasePointerCapture(event.pointerId);
		} catch {
			/* already released */
		}
	};

	if (!mainLayer || !markerLayer) {
		return (
			<Box
				sx={{
					flex: 1,
					minHeight: 220,
					height: '100%',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					border: '1px dashed',
					borderColor: 'divider',
					borderRadius: 1,
					bgcolor: 'background.default',
					p: 3,
				}}
			>
				<Typography color={error ? 'error' : 'text.secondary'}>
					{error ?? status}
				</Typography>
			</Box>
		);
	}

	const stageWidth = mainLayer.widthPts * displayScale;
	const stageHeight = mainLayer.heightPts * displayScale;
	const markerWidth = markerLayer.widthPts * displayScale;
	const markerHeight = markerLayer.heightPts * displayScale;

	const offsetPts = computeMarkerPreviewOffsetPts(delta);
	const markerLeft = offsetPts.left * displayScale;
	const markerTop = offsetPts.top * displayScale;

	const showGuides = enableCut;

	return (
		<Box
			sx={{
				flex: 1,
				minHeight: 0,
				height: '100%',
				width: '100%',
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<Typography variant="body2" sx={{ mb: 1, flexShrink: 0 }}>
				Δ ({delta.x}, {delta.y}) pt
				{enableCut && cutRegions.length > 0
					? ` · ${cutRegions.length} cut${cutRegions.length === 1 ? '' : 's'}`
					: ''}
			</Typography>
			<Box
				ref={viewportRef}
				sx={{
					flex: 1,
					minHeight: { xs: 220, md: 0 },
					width: '100%',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					overflow: 'auto',
					WebkitOverflowScrolling: 'touch',
				}}
			>
				<Box
					ref={containerRef}
					tabIndex={0}
					onClick={() => containerRef.current?.focus()}
					onKeyDown={handleKeyDown}
					onPointerDown={handlePointerDown}
					onPointerMove={handlePointerMove}
					onPointerUp={handlePointerUp}
					onPointerCancel={() => {
						dragOrigin.current = null;
						setDraft(null);
					}}
					role="application"
					aria-label={
						enableCut
							? 'Interactive overlay preview. Drag to draw cut rectangles. Use arrow keys to move the marker.'
							: 'Interactive overlay preview. Use arrow keys to move the marker.'
					}
					sx={{
						position: 'relative',
						width: px(stageWidth),
						height: px(stageHeight),
						flexShrink: 0,
						overflow: 'hidden',
						border: '1px solid',
						borderColor: 'divider',
						borderRadius: 1,
						bgcolor: '#fff',
						outline: 'none',
						boxShadow: '0 10px 30px rgba(28, 25, 22, 0.08)',
						'&:focus': {
							boxShadow: '0 0 0 2px #1b3a4b, 0 10px 30px rgba(28, 25, 22, 0.08)',
						},
						cursor: enableCut ? 'crosshair' : 'pointer',
						touchAction: enableCut ? 'none' : 'auto',
						userSelect: 'none',
					}}
				>
					<img
						src={mainLayer.src}
						alt="Main PDF page 1"
						draggable={false}
						style={{
							position: 'absolute',
							left: 0,
							top: 0,
							width: stageWidth,
							height: stageHeight,
							userSelect: 'none',
							pointerEvents: 'none',
						}}
					/>
					<img
						src={markerLayer.src}
						alt="Marker PDF page 1"
						draggable={false}
						style={{
							position: 'absolute',
							left: markerLeft,
							top: markerTop,
							width: markerWidth,
							height: markerHeight,
							userSelect: 'none',
							pointerEvents: 'none',
							opacity: 0.85,
						}}
					/>
					{showGuides &&
						cutRegions.map((region) => {
							const box = pdfCutRectToCssBox(
								region,
								displayScale,
								mainLayer.heightPts
							);
							return (
								<Box
									key={region.id}
									sx={{
										...GUIDE_SX,
										left: px(box.left),
										top: px(box.top),
										width: px(box.width),
										height: px(box.height),
									}}
								/>
							);
						})}
					{showGuides && draft && (
						<Box
							sx={{
								...GUIDE_SX,
								left: px(draft.left),
								top: px(draft.top),
								width: px(draft.width),
								height: px(draft.height),
							}}
						/>
					)}
				</Box>
			</Box>
		</Box>
	);
};

export default OverlayPreview;
