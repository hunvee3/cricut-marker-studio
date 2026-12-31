import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, IconButton, Stack, Typography } from '@mui/material';
import ZoomInOutlinedIcon from '@mui/icons-material/ZoomInOutlined';
import ZoomOutOutlinedIcon from '@mui/icons-material/ZoomOutOutlined';
import type { CutterSourceImage, CutLine } from '../../cards/imageCutterTypes';
import { useI18n } from '../../i18n/useI18n';

const PREVIEW_ZOOM_MIN = 0.25;
const PREVIEW_ZOOM_MAX = 8;
const PREVIEW_ZOOM_STEP = 0.25;

const clampPreviewZoom = (value: number): number =>
	Math.min(PREVIEW_ZOOM_MAX, Math.max(PREVIEW_ZOOM_MIN, value));

type ViewState = {
	zoom: number;
	pan: { x: number; y: number };
	fitScale: number;
	viewport: { width: number; height: number };
};

type ImageCutterPreviewProps = {
	source: CutterSourceImage | null;
	lines: CutLine[];
	selectedLineId: string | null;
	onSelectLine: (id: string | null) => void;
	onMoveLine: (id: string, positionPx: number) => void;
	onViewChange?: (view: ViewState) => void;
};

const ImageCutterPreview = ({
	source,
	lines,
	selectedLineId,
	onSelectLine,
	onMoveLine,
	onViewChange,
}: ImageCutterPreviewProps) => {
	const { t } = useI18n();
	const viewportRef = useRef<HTMLDivElement>(null);
	const [zoom, setZoom] = useState(1);
	const [pan, setPan] = useState({ x: 0, y: 0 });
	const [dragging, setDragging] = useState(false);
	const [viewport, setViewport] = useState({ width: 0, height: 0 });
	const panDrag = useRef<{
		pointerId: number;
		x: number;
		y: number;
		panX: number;
		panY: number;
	} | null>(null);
	const lineDrag = useRef<{
		pointerId: number;
		id: string;
		orientation: CutLine['orientation'];
	} | null>(null);

	useEffect(() => {
		const node = viewportRef.current;
		if (!node) return;
		const update = () =>
			setViewport({ width: node.clientWidth, height: node.clientHeight });
		update();
		const observer = new ResizeObserver(update);
		observer.observe(node);
		return () => observer.disconnect();
	}, [source]);

	const fitScale = useMemo(() => {
		if (!source || viewport.width < 8 || viewport.height < 8) return 1;
		return Math.min(
			(viewport.width - 16) / source.pixelWidth,
			(viewport.height - 16) / source.pixelHeight
		);
	}, [source, viewport.height, viewport.width]);

	useEffect(() => {
		onViewChange?.({ zoom, pan, fitScale, viewport });
	}, [fitScale, onViewChange, pan, viewport, zoom]);

	useEffect(() => {
		setZoom(1);
		setPan({ x: 0, y: 0 });
	}, [source?.url]);

	useEffect(() => {
		const node = viewportRef.current;
		if (!node) return;
		const onWheel = (event: WheelEvent) => {
			event.preventDefault();
			setZoom((value) =>
				clampPreviewZoom(value + (event.deltaY < 0 ? PREVIEW_ZOOM_STEP : -PREVIEW_ZOOM_STEP))
			);
		};
		node.addEventListener('wheel', onWheel, { passive: false });
		return () => node.removeEventListener('wheel', onWheel);
	}, [source]);

	const scale = fitScale * zoom;

	const clientToImage = (clientX: number, clientY: number) => {
		const node = viewportRef.current;
		if (!node || !source) return null;
		const rect = node.getBoundingClientRect();
		const imageLeft = rect.width / 2 + pan.x - (source.pixelWidth * scale) / 2;
		const imageTop = rect.height / 2 + pan.y - (source.pixelHeight * scale) / 2;
		return {
			x: (clientX - rect.left - imageLeft) / scale,
			y: (clientY - rect.top - imageTop) / scale,
		};
	};

	const movePointer = (pointerId: number, clientX: number, clientY: number) => {
		const line = lineDrag.current;
		if (line && line.pointerId === pointerId) {
			const point = clientToImage(clientX, clientY);
			if (!point) return;
			onMoveLine(line.id, line.orientation === 'vertical' ? point.x : point.y);
			return;
		}
		const drag = panDrag.current;
		if (!drag || drag.pointerId !== pointerId) return;
		setPan({
			x: drag.panX + (clientX - drag.x),
			y: drag.panY + (clientY - drag.y),
		});
	};

	const endPointer = (pointerId: number) => {
		if (lineDrag.current?.pointerId === pointerId) lineDrag.current = null;
		if (panDrag.current?.pointerId === pointerId) {
			panDrag.current = null;
			setDragging(false);
		}
	};

	if (!source) {
		return (
			<Box
				sx={{
					flex: 1,
					minHeight: { xs: 220, md: 320 },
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
					{t('imageCutterNeedImage')}
				</Typography>
			</Box>
		);
	}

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
			<Stack direction="row" spacing={0.5} alignItems="center" justifyContent="flex-end">
				<IconButton
					size="small"
					aria-label={t('zoomOut')}
					disabled={zoom <= PREVIEW_ZOOM_MIN}
					onClick={() => setZoom((value) => clampPreviewZoom(value - PREVIEW_ZOOM_STEP))}
				>
					<ZoomOutOutlinedIcon fontSize="small" />
				</IconButton>
				<Typography variant="caption" sx={{ minWidth: 44, textAlign: 'center', fontWeight: 700 }}>
					{Math.round(zoom * 100)}%
				</Typography>
				<IconButton
					size="small"
					aria-label={t('zoomIn')}
					disabled={zoom >= PREVIEW_ZOOM_MAX}
					onClick={() => setZoom((value) => clampPreviewZoom(value + PREVIEW_ZOOM_STEP))}
				>
					<ZoomInOutlinedIcon fontSize="small" />
				</IconButton>
				<Button
					size="small"
					onClick={() => {
						setZoom(1);
						setPan({ x: 0, y: 0 });
					}}
				>
					{t('fitPreview')}
				</Button>
			</Stack>
			<Box
				ref={viewportRef}
				onPointerDown={(event) => {
					if (event.button !== 0 || lineDrag.current) return;
					panDrag.current = {
						pointerId: event.pointerId,
						x: event.clientX,
						y: event.clientY,
						panX: pan.x,
						panY: pan.y,
					};
					try {
						event.currentTarget.setPointerCapture(event.pointerId);
					} catch {
						/* Capture can fail for synthetic or already-released pointers. */
					}
					setDragging(true);
					onSelectLine(null);
				}}
				onPointerMove={(event) => {
					movePointer(event.pointerId, event.clientX, event.clientY);
				}}
				onPointerUp={(event) => {
					endPointer(event.pointerId);
				}}
				onPointerCancel={() => {
					lineDrag.current = null;
					panDrag.current = null;
					setDragging(false);
				}}
				sx={{
					flex: 1,
					minHeight: { xs: 280, md: 360 },
					width: '100%',
					overflow: 'hidden',
					position: 'relative',
					borderRadius: 1,
					bgcolor: 'rgba(27, 58, 75, 0.04)',
					cursor: dragging ? 'grabbing' : 'grab',
					touchAction: 'none',
					userSelect: 'none',
				}}
			>
				<Box
					sx={{
						position: 'absolute',
						left: '50%',
						top: '50%',
						width: source.pixelWidth * scale,
						height: source.pixelHeight * scale,
						transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px))`,
					}}
				>
					<Box
						component="img"
						src={source.url}
						alt={source.fileName}
						draggable={false}
						sx={{
							display: 'block',
							width: '100%',
							height: '100%',
							pointerEvents: 'none',
						}}
					/>
					{lines.map((line) => {
						const selected = line.id === selectedLineId;
						const horizontal = line.orientation === 'horizontal';
						return (
							<Box
								key={line.id}
								onPointerDown={(event) => {
									event.stopPropagation();
									lineDrag.current = {
										pointerId: event.pointerId,
										id: line.id,
										orientation: line.orientation,
									};
									try {
										event.currentTarget.setPointerCapture(event.pointerId);
									} catch {
										/* Capture can fail for synthetic or already-released pointers. */
									}
									onSelectLine(line.id);
								}}
								onPointerMove={(event) => {
									movePointer(event.pointerId, event.clientX, event.clientY);
								}}
								onPointerUp={(event) => {
									endPointer(event.pointerId);
								}}
								sx={{
									position: 'absolute',
									cursor: horizontal ? 'ns-resize' : 'ew-resize',
									...(horizontal
										? {
												left: 0,
												right: 0,
												top: line.positionPx * scale - 4,
												height: 8,
											}
										: {
												top: 0,
												bottom: 0,
												left: line.positionPx * scale - 4,
												width: 8,
											}),
								}}
							>
								<Box
									sx={{
										position: 'absolute',
										bgcolor: selected ? '#d32f2f' : '#1565c0',
										opacity: 0.95,
										pointerEvents: 'none',
										...(horizontal
											? {
													left: 0,
													right: 0,
													top: 3,
													height: 2,
												}
											: {
													top: 0,
													bottom: 0,
													left: 3,
													width: 2,
												}),
									}}
								/>
							</Box>
						);
					})}
				</Box>
			</Box>
		</Box>
	);
};

export default ImageCutterPreview;
export type { ViewState as ImageCutterViewState };
