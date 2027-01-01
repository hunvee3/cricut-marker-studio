import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
	Alert,
	Box,
	IconButton,
	Slider,
	Tooltip,
	Typography,
} from '@mui/material';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowLeftIcon from '@mui/icons-material/KeyboardArrowLeft';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp';
import RotateLeftIcon from '@mui/icons-material/RotateLeft';
import RotateRightIcon from '@mui/icons-material/RotateRight';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import { accents } from '../../theme/accents';
import { useMainPDFAtom } from '../../store/atoms/mainPDFAtom';
import { useMarkerPDFAtom } from '../../store/atoms/markerPDFAtom';
import { useOffsetAtom } from '../../store/atoms/offsetAtom';
import { useEnableCutAtom } from '../../store/atoms/enableCutAtom';
import { useCutRegionsAtom } from '../../store/atoms/cutRegionsAtom';
import { useMainRotationAtom } from '../../store/atoms/mainRotationAtom';
import { useMarkerRotationAtom } from '../../store/atoms/markerRotationAtom';
import {
	clampPreviewZoom,
	PREVIEW_ZOOM_MAX,
	PREVIEW_ZOOM_MIN,
	PREVIEW_ZOOM_STEP,
	usePreviewZoomAtom,
} from '../../store/atoms/previewZoomAtom';
import {
	clampMarkerOpacity,
	useMarkerOpacityAtom,
} from '../../store/atoms/markerOpacityAtom';
import {
	clampMainOpacity,
	useMainOpacityAtom,
} from '../../store/atoms/mainOpacityAtom';
import { renderPdfPage } from '../../helpers/renderPdfPage';
import { computeMarkerPreviewOffsetPts } from '../../helpers/markerPreviewPosition';
import { cssRectToPdfCutRect } from '../../helpers/cssRectToPdfCutRect';
import { pdfCutRectToCssBox } from '../../helpers/pdfCutRectToCssBox';
import { destinationMainPage } from '../../helpers/a4Destination';
import { usePageSizeAtom } from '../../store/atoms/preferencesAtom';
import {
	addQuarterTurn,
	rotatedPageSize,
	type QuarterTurn,
} from '../../helpers/quarterTurn';
import { HelpLabel } from '../atoms/FieldWithHelp';
import { useElementWidth } from '../../hooks/useElementWidth';
import { useI18n } from '../../i18n/useI18n';
import type { MessageKey } from '../../i18n/messages';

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

const px = (n: number) => `${n}px`;

const TOOL_BTN_SX = { width: 40, height: 40, flexShrink: 0 };

const SLIDER_SX = {
	flex: 1,
	minWidth: 72,
	mx: 0.75,
};

const GUIDE_SX = {
	position: 'absolute' as const,
	border: '1.5px solid rgba(220, 40, 40, 0.95)',
	backgroundColor: 'rgba(220, 40, 40, 0.25)',
	pointerEvents: 'none' as const,
	boxSizing: 'border-box' as const,
};

const ControlGroup = ({
	label,
	help,
	tone,
	children,
}: {
	label: string;
	help: string;
	tone?: { accent: string; soft: string };
	children: ReactNode;
}) => (
	<Box
		sx={{
			display: 'grid',
			gridTemplateColumns: 'minmax(76px, auto) minmax(0, 1fr)',
			alignItems: 'center',
			columnGap: 0.5,
			width: '100%',
			minHeight: 48,
			px: 1,
			boxSizing: 'border-box',
			borderRadius: 1,
			border: '1px solid',
			borderColor: 'divider',
			bgcolor: tone?.soft ?? 'background.default',
		}}
	>
		<Typography
			variant="caption"
			sx={{
				fontWeight: 700,
				color: tone?.accent ?? 'text.secondary',
				whiteSpace: 'nowrap',
			}}
		>
			<HelpLabel label={label} help={help} />
		</Typography>
		<Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>{children}</Box>
	</Box>
);

const rotatedLayerStyle = (
	layer: Layer,
	turn: QuarterTurn,
	scale: number,
	left: number,
	top: number,
	opacity: number
) => {
	const rotated = rotatedPageSize(
		{ width: layer.widthPts, height: layer.heightPts },
		turn
	);
	const wrapW = rotated.width * scale;
	const wrapH = rotated.height * scale;
	const imgW = layer.widthPts * scale;
	const imgH = layer.heightPts * scale;
	return {
		wrap: {
			position: 'absolute' as const,
			left,
			top,
			width: wrapW,
			height: wrapH,
			pointerEvents: 'none' as const,
			opacity,
		},
		img: {
			position: 'absolute' as const,
			left: (wrapW - imgW) / 2,
			top: (wrapH - imgH) / 2,
			width: imgW,
			height: imgH,
			transform: `rotate(${-turn}deg)`,
			transformOrigin: 'center center',
			userSelect: 'none' as const,
			pointerEvents: 'none' as const,
		},
	};
};

const OverlayPreview = () => {
	const { t } = useI18n();
	const [mainPdf] = useMainPDFAtom();
	const [markerPdf] = useMarkerPDFAtom();
	const [delta, setDelta] = useOffsetAtom();
	const [enableCut] = useEnableCutAtom();
	const [cutRegions, setCutRegions] = useCutRegionsAtom();
	const [mainRotation, setMainRotation] = useMainRotationAtom();
	const [markerRotation, setMarkerRotation] = useMarkerRotationAtom();
	const [zoom, setZoom] = usePreviewZoomAtom();
	const [markerOpacity, setMarkerOpacity] = useMarkerOpacityAtom();
	const [mainOpacity, setMainOpacity] = useMainOpacityAtom();
	const [pageSize] = usePageSizeAtom();
	const viewportRef = useRef<HTMLDivElement>(null);
	const containerRef = useRef<HTMLDivElement>(null);
	const [mainLayer, setMainLayer] = useState<Layer | null>(null);
	const [markerLayer, setMarkerLayer] = useState<Layer | null>(null);
	const previewReady = Boolean(mainLayer && markerLayer);
	const viewportWidth = useElementWidth(viewportRef, previewReady);
	const [statusKey, setStatusKey] = useState<MessageKey | ''>('uploadMainAndMarker');
	const [errorKey, setErrorKey] = useState<MessageKey | null>(null);
	const [draft, setDraft] = useState<DraftCss | null>(null);
	const [panning, setPanning] = useState(false);
	const dragOrigin = useRef<{ x: number; y: number } | null>(null);
	const panOrigin = useRef<{
		x: number;
		y: number;
		scrollLeft: number;
		scrollTop: number;
	} | null>(null);

	useEffect(() => {
		let cancelled = false;

		const load = async () => {
			setErrorKey(null);
			if (!mainPdf?.file && !markerPdf?.file) {
				setMainLayer(null);
				setMarkerLayer(null);
				setStatusKey('uploadMainAndMarker');
				return;
			}
			if (!mainPdf?.file || !markerPdf?.file) {
				setMainLayer(null);
				setMarkerLayer(null);
				setStatusKey('uploadBothPdfs');
				return;
			}

			setStatusKey('renderingPreview');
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
				setStatusKey('');
			} catch (e) {
				if (cancelled) return;
				console.error(e);
				setMainLayer(null);
				setMarkerLayer(null);
				setErrorKey('failedOverlayPreview');
				setStatusKey('previewUnavailable');
			}
		};

		void load();
		return () => {
			cancelled = true;
		};
	}, [mainPdf?.file, markerPdf?.file]);

	const dest = useMemo(() => {
		if (!mainLayer) return null;
		return destinationMainPage(
			{ width: mainLayer.widthPts, height: mainLayer.heightPts },
			mainRotation,
			pageSize
		);
	}, [mainLayer, mainRotation, pageSize]);

	const fitScale = useMemo(() => {
		if (!dest) return 1;
		const available = Math.max(120, viewportWidth);
		return Math.min(1, available / dest.widthPts);
	}, [dest, viewportWidth]);

	const displayScale = fitScale * zoom;

	const rotateMain = (deltaTurn: 90 | -90) => {
		if (!previewReady) return;
		setMainRotation((prev) => addQuarterTurn(prev, deltaTurn));
		setCutRegions([]);
	};

	const rotateMarker = (deltaTurn: 90 | -90) => {
		if (!previewReady) return;
		setMarkerRotation((prev) => addQuarterTurn(prev, deltaTurn));
	};

	const nudge = (dx: number, dy: number) => {
		if (!mainLayer || !markerLayer) return;
		setDelta((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
	};

	const holdTimer = useRef<number | null>(null);
	const holdRepeat = useRef<number | null>(null);

	const stopHoldNudge = () => {
		if (holdTimer.current !== null) {
			window.clearTimeout(holdTimer.current);
			holdTimer.current = null;
		}
		if (holdRepeat.current !== null) {
			window.clearInterval(holdRepeat.current);
			holdRepeat.current = null;
		}
	};

	const startHoldNudge = (dx: number, dy: number) => {
		stopHoldNudge();
		nudge(dx, dy);
		holdTimer.current = window.setTimeout(() => {
			holdRepeat.current = window.setInterval(() => nudge(dx, dy), 80);
		}, 280);
	};

	useEffect(() => () => stopHoldNudge(), []);

	const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
		if (!mainLayer || !markerLayer) return;

		switch (event.key) {
			case 'ArrowRight':
				nudge(1, 0);
				break;
			case 'ArrowLeft':
				nudge(-1, 0);
				break;
			case 'ArrowUp':
				nudge(0, 1);
				break;
			case 'ArrowDown':
				nudge(0, -1);
				break;
			default:
				return;
		}
		event.preventDefault();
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

	const startPan = (event: React.PointerEvent<HTMLDivElement>) => {
		const viewport = viewportRef.current;
		if (!viewport || enableCut) return;
		panOrigin.current = {
			x: event.clientX,
			y: event.clientY,
			scrollLeft: viewport.scrollLeft,
			scrollTop: viewport.scrollTop,
		};
		setPanning(true);
		event.currentTarget.setPointerCapture(event.pointerId);
		event.preventDefault();
	};

	const movePan = (event: React.PointerEvent<HTMLDivElement>) => {
		const viewport = viewportRef.current;
		const origin = panOrigin.current;
		if (!viewport || !origin) return false;
		viewport.scrollLeft = origin.scrollLeft - (event.clientX - origin.x);
		viewport.scrollTop = origin.scrollTop - (event.clientY - origin.y);
		return true;
	};

	const endPan = (event: React.PointerEvent<HTMLDivElement>) => {
		if (!panOrigin.current) return false;
		panOrigin.current = null;
		setPanning(false);
		try {
			event.currentTarget.releasePointerCapture(event.pointerId);
		} catch {
			/* already released */
		}
		return true;
	};

	const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
		containerRef.current?.focus();
		if (!mainLayer || !markerLayer) return;
		if (!enableCut) {
			startPan(event);
			return;
		}
		event.preventDefault();
		const pt = stagePoint(event.clientX, event.clientY);
		dragOrigin.current = pt;
		setDraft({ left: pt.x, top: pt.y, width: 0, height: 0 });
		event.currentTarget.setPointerCapture(event.pointerId);
	};

	const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
		if (movePan(event)) return;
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
		if (endPan(event)) return;
		if (!enableCut || !dragOrigin.current || !dest) {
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
			dest.widthPts,
			dest.heightPts,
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

	const handlePointerCancel = (event: React.PointerEvent<HTMLDivElement>) => {
		if (endPan(event)) return;
		dragOrigin.current = null;
		setDraft(null);
	};

	const controlsDisabled = !previewReady;

	const toolbar = (
		<Box
			sx={{
				display: 'grid',
				gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
				gap: 1,
				mb: 1,
				flexShrink: 0,
				width: '100%',
			}}
		>
			<ControlGroup
				label={t('mainRotationLabel', { deg: mainRotation })}
				help={t('mainRotationHelp')}
				tone={accents.main}
			>
				<Tooltip title={t('rotateMainCcw')}>
					<span>
						<IconButton
							size="small"
							disabled={controlsDisabled}
							onClick={() => rotateMain(90)}
							aria-label={t('rotateMainCcw')}
							sx={TOOL_BTN_SX}
						>
							<RotateLeftIcon fontSize="small" />
						</IconButton>
					</span>
				</Tooltip>
				<Tooltip title={t('rotateMainCw')}>
					<span>
						<IconButton
							size="small"
							disabled={controlsDisabled}
							onClick={() => rotateMain(-90)}
							aria-label={t('rotateMainCw')}
							sx={TOOL_BTN_SX}
						>
							<RotateRightIcon fontSize="small" />
						</IconButton>
					</span>
				</Tooltip>
				<Tooltip title={t('mainOpacity')}>
					<Slider
						size="small"
						min={0}
						max={1}
						step={0.05}
						value={mainOpacity}
						disabled={controlsDisabled}
						onChange={(_, value) =>
							setMainOpacity(clampMainOpacity(Array.isArray(value) ? value[0] : value))
						}
						aria-label={t('mainOpacity')}
						sx={SLIDER_SX}
					/>
				</Tooltip>
			</ControlGroup>
			<ControlGroup
				label={t('markerRotationLabel', { deg: markerRotation })}
				help={t('markerRotationHelp')}
				tone={accents.marker}
			>
				<Tooltip title={t('rotateMarkerCcw')}>
					<span>
						<IconButton
							size="small"
							disabled={controlsDisabled}
							onClick={() => rotateMarker(90)}
							aria-label={t('rotateMarkerCcw')}
							sx={TOOL_BTN_SX}
						>
							<RotateLeftIcon fontSize="small" />
						</IconButton>
					</span>
				</Tooltip>
				<Tooltip title={t('rotateMarkerCw')}>
					<span>
						<IconButton
							size="small"
							disabled={controlsDisabled}
							onClick={() => rotateMarker(-90)}
							aria-label={t('rotateMarkerCw')}
							sx={TOOL_BTN_SX}
						>
							<RotateRightIcon fontSize="small" />
						</IconButton>
					</span>
				</Tooltip>
				<Tooltip title={t('markerOpacity')}>
					<Slider
						size="small"
						min={0}
						max={1}
						step={0.05}
						value={markerOpacity}
						disabled={controlsDisabled}
						onChange={(_, value) =>
							setMarkerOpacity(clampMarkerOpacity(Array.isArray(value) ? value[0] : value))
						}
						aria-label={t('markerOpacity')}
						sx={SLIDER_SX}
					/>
				</Tooltip>
			</ControlGroup>
			<ControlGroup
				label={t('zoom')}
				help={t('zoomHelp')}
			>
				<IconButton
					size="small"
					disabled={controlsDisabled || zoom <= PREVIEW_ZOOM_MIN}
					onClick={() => setZoom((prev) => clampPreviewZoom(prev - PREVIEW_ZOOM_STEP))}
					aria-label={t('zoomOut')}
					sx={TOOL_BTN_SX}
				>
					<ZoomOutIcon fontSize="small" />
				</IconButton>
				<Typography variant="caption" sx={{ minWidth: 44, textAlign: 'center', fontWeight: 700 }}>
					{Math.round(zoom * 100)}%
				</Typography>
				<IconButton
					size="small"
					disabled={controlsDisabled || zoom >= PREVIEW_ZOOM_MAX}
					onClick={() => setZoom((prev) => clampPreviewZoom(prev + PREVIEW_ZOOM_STEP))}
					aria-label={t('zoomIn')}
					sx={TOOL_BTN_SX}
				>
					<ZoomInIcon fontSize="small" />
				</IconButton>
			</ControlGroup>
			<ControlGroup
				label={t('move')}
				help={t('moveHelp')}
			>
				<IconButton
					size="small"
					disabled={controlsDisabled}
					onPointerDown={() => startHoldNudge(-1, 0)}
					onPointerUp={stopHoldNudge}
					onPointerLeave={stopHoldNudge}
					onPointerCancel={stopHoldNudge}
					aria-label={t('moveMarkerLeft')}
					sx={TOOL_BTN_SX}
				>
					<KeyboardArrowLeftIcon fontSize="small" />
				</IconButton>
				<IconButton
					size="small"
					disabled={controlsDisabled}
					onPointerDown={() => startHoldNudge(0, 1)}
					onPointerUp={stopHoldNudge}
					onPointerLeave={stopHoldNudge}
					onPointerCancel={stopHoldNudge}
					aria-label={t('moveMarkerUp')}
					sx={TOOL_BTN_SX}
				>
					<KeyboardArrowUpIcon fontSize="small" />
				</IconButton>
				<IconButton
					size="small"
					disabled={controlsDisabled}
					onPointerDown={() => startHoldNudge(0, -1)}
					onPointerUp={stopHoldNudge}
					onPointerLeave={stopHoldNudge}
					onPointerCancel={stopHoldNudge}
					aria-label={t('moveMarkerDown')}
					sx={TOOL_BTN_SX}
				>
					<KeyboardArrowDownIcon fontSize="small" />
				</IconButton>
				<IconButton
					size="small"
					disabled={controlsDisabled}
					onPointerDown={() => startHoldNudge(1, 0)}
					onPointerUp={stopHoldNudge}
					onPointerLeave={stopHoldNudge}
					onPointerCancel={stopHoldNudge}
					aria-label={t('moveMarkerRight')}
					sx={TOOL_BTN_SX}
				>
					<KeyboardArrowRightIcon fontSize="small" />
				</IconButton>
			</ControlGroup>
		</Box>
	);

	if (!mainLayer || !markerLayer || !dest) {
		return (
			<Box
				sx={{
					flex: 1,
					minHeight: 220,
					height: '100%',
					display: 'flex',
					flexDirection: 'column',
				}}
			>
				{toolbar}
				<Box
					sx={{
						flex: 1,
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
					<Typography color={errorKey ? 'error' : 'text.secondary'}>
						{errorKey ? t(errorKey) : statusKey ? t(statusKey) : ''}
					</Typography>
				</Box>
			</Box>
		);
	}

	const stageWidth = dest.widthPts * displayScale;
	const stageHeight = dest.heightPts * displayScale;
	const rotatedMain = rotatedPageSize(
		{ width: mainLayer.widthPts, height: mainLayer.heightPts },
		mainRotation
	);
	const mainLeft = ((dest.widthPts - rotatedMain.width) / 2) * displayScale;
	const mainTop = ((dest.heightPts - rotatedMain.height) / 2) * displayScale;
	const mainDraw = rotatedLayerStyle(
		mainLayer,
		mainRotation,
		displayScale,
		mainLeft,
		mainTop,
		mainOpacity
	);

	const offsetPts = computeMarkerPreviewOffsetPts(delta);
	const markerDraw = rotatedLayerStyle(
		markerLayer,
		markerRotation,
		displayScale,
		offsetPts.left * displayScale,
		offsetPts.top * displayScale,
		markerOpacity
	);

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
			{toolbar}
			{dest.cropOverflow && (
				<Alert severity="warning" sx={{ mb: 1, flexShrink: 0 }}>
					{t('cropOverflowWarning', { pageSize })}
				</Alert>
			)}
			<Typography variant="body2" sx={{ mb: 1, flexShrink: 0 }}>
				Δ ({delta.x}, {delta.y}) pt
				{enableCut && cutRegions.length > 0
					? ` · ${t(cutRegions.length === 1 ? 'cutCount' : 'cutCountPlural', {
							count: cutRegions.length,
						})}`
					: ''}
			</Typography>
			<Box
				ref={viewportRef}
				onPointerDown={(event) => {
					if (enableCut) return;
					if (event.target !== event.currentTarget) return;
					startPan(event);
				}}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerUp}
				onPointerCancel={handlePointerCancel}
				sx={{
					flex: 1,
					minHeight: { xs: 220, md: 0 },
					width: '100%',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					overflow: 'auto',
					WebkitOverflowScrolling: 'touch',
					cursor: enableCut ? 'default' : panning ? 'grabbing' : 'grab',
					touchAction: enableCut ? 'auto' : 'none',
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
					onPointerCancel={handlePointerCancel}
					role="application"
					aria-label={
						enableCut ? t('overlayPreviewCutAria') : t('overlayPreviewPanAria')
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
						cursor: enableCut ? 'crosshair' : panning ? 'grabbing' : 'grab',
						touchAction: 'none',
						userSelect: 'none',
					}}
				>
					<Box sx={mainDraw.wrap}>
						<img
							src={mainLayer.src}
							alt={t('mainPdfPageAlt')}
							draggable={false}
							style={mainDraw.img}
						/>
					</Box>
					<Box sx={markerDraw.wrap}>
						<img
							src={markerLayer.src}
							alt={t('markerPdfPageAlt')}
							draggable={false}
							style={markerDraw.img}
						/>
					</Box>
					{showGuides &&
						cutRegions.map((region) => {
							const box = pdfCutRectToCssBox(
								region,
								displayScale,
								dest.heightPts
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
