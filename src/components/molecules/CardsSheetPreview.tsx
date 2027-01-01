import { useEffect, useMemo, useRef, useState } from 'react';
import {
	Box,
	Button,
	IconButton,
	Stack,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from '@mui/material';
import ZoomInOutlinedIcon from '@mui/icons-material/ZoomInOutlined';
import ZoomOutOutlinedIcon from '@mui/icons-material/ZoomOutOutlined';
import { HelpLabel } from '../atoms/FieldWithHelp';
import { useCardsDeckAtom } from '../../store/atoms/cardsDeckAtom';
import { useCardsLayoutAtom } from '../../store/atoms/cardsLayoutAtom';
import { useCardsAdvancedSlotsAtom } from '../../store/atoms/cardsAdvancedSlotsAtom';
import { usePageSizeAtom } from '../../store/atoms/preferencesAtom';
import {
	composeCardsSheets,
	cssObjectFitForImageFit,
	normalizeCardBleedMode,
	normalizeCardImageFit,
	type CardsComposedPage,
	type CardsSheetPlacement,
} from '../../helpers/composeCardsSheets';
import {
	rotatedPlacementGeometry,
	type ExpandBleedInsets,
	buildCardBleedStripUrls,
	expandBleedInsets,
	type CardBleedStripUrls,
} from '../../helpers/cardBleedStrips';
import { normalizeQuarterTurn } from '../../helpers/quarterTurn';
import { CUT_MARK_STROKE_MM } from '../../helpers/cardCutMarks';
import { getPortraitPageMm, type PageSize } from '../../helpers/pageSize';
import { useElementSize } from '../../hooks/useElementWidth';
import type { CardBleedMode, CardSlotRect } from '../../cards/types';
import { useI18n } from '../../i18n/useI18n';

/** MUI `sx` treats bare numbers as theme spacing — always pass CSS pixels as strings. */
const px = (n: number) => `${n}px`;

const FRAME_CSS = 'rgb(51, 51, 51)';
const FRAME_STROKE_MM = 0.2;
const PREVIEW_ZOOM_MIN = 0.5;
const PREVIEW_ZOOM_MAX = 6;
const PREVIEW_ZOOM_STEP = 0.25;

type PreviewSide = 'front' | 'back';

const clampPreviewZoom = (value: number): number =>
	Math.min(PREVIEW_ZOOM_MAX, Math.max(PREVIEW_ZOOM_MIN, value));

const placementTransform = (placement: CardsSheetPlacement): string => {
	const parts: string[] = [];
	if (placement.mirrorX) parts.push('scaleX(-1)');
	if (placement.mirrorY) parts.push('scaleY(-1)');
	if (Math.abs(placement.draw.rotationDeg) > 1e-6) {
		parts.push(`rotate(${placement.draw.rotationDeg}deg)`);
	}
	return parts.join(' ');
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

const ExpandPlacementArt = ({
	placement,
	scale,
	objectFit,
	strips,
	rotated = false,
}: {
	placement: CardsSheetPlacement;
	scale: number;
	objectFit: 'fill' | 'cover' | 'contain';
	strips: CardBleedStripUrls | undefined;
	rotated?: boolean;
}) => {
	const clip = placement.clipBox;
	let draw: CardSlotRect;
	let insets: ExpandBleedInsets;

	if (rotated) {
		const geom = rotatedPlacementGeometry(placement);
		draw = geom.draw;
		insets = geom.insets;
	} else {
		draw = placement.draw;
		insets = expandBleedInsets(draw, clip);
	}
	const drawLeft = (draw.xMm - clip.xMm) * scale;
	const drawTop = (draw.yMm - clip.yMm) * scale;
	const drawW = draw.widthMm * scale;
	const drawH = draw.heightMm * scale;
	const left = insets.left * scale;
	const right = insets.right * scale;
	const top = insets.top * scale;
	const bottom = insets.bottom * scale;

	if (!placement.asset) {
		return (
			<Box
				sx={{
					position: 'absolute',
					inset: 0,
					bgcolor: 'rgba(28, 25, 22, 0.04)',
				}}
			/>
		);
	}

	return (
		<>
			{stretchStrip(strips?.left, {
				left: drawLeft - left,
				top: drawTop,
				width: left,
				height: drawH,
			})}
			{stretchStrip(strips?.right, {
				left: drawLeft + drawW,
				top: drawTop,
				width: right,
				height: drawH,
			})}
			{stretchStrip(strips?.top, {
				left: drawLeft,
				top: drawTop - top,
				width: drawW,
				height: top,
			})}
			{stretchStrip(strips?.bottom, {
				left: drawLeft,
				top: drawTop + drawH,
				width: drawW,
				height: bottom,
			})}
			{stretchStrip(strips?.topLeft, {
				left: drawLeft - left,
				top: drawTop - top,
				width: left,
				height: top,
			})}
			{stretchStrip(strips?.topRight, {
				left: drawLeft + drawW,
				top: drawTop - top,
				width: right,
				height: top,
			})}
			{stretchStrip(strips?.bottomLeft, {
				left: drawLeft - left,
				top: drawTop + drawH,
				width: left,
				height: bottom,
			})}
			{stretchStrip(strips?.bottomRight, {
				left: drawLeft + drawW,
				top: drawTop + drawH,
				width: right,
				height: bottom,
			})}
			<Box
				sx={{
					position: 'absolute',
					left: px(drawLeft),
					top: px(drawTop),
					width: px(drawW),
					height: px(drawH),
					overflow: 'hidden',
				}}
			>
				<Box
					component="img"
					src={placement.asset.url}
					alt={placement.asset.fileName}
					sx={{
						width: '100%',
						height: '100%',
						objectFit,
						display: 'block',
						pointerEvents: 'none',
						userSelect: 'none',
					}}
				/>
			</Box>
		</>
	);
};

const SheetPage = ({
	page,
	scale,
	objectFit,
	bleedMode,
	stripsByAsset,
	rotated = false,
}: {
	page: CardsComposedPage;
	scale: number;
	objectFit: 'fill' | 'cover' | 'contain';
	bleedMode: CardBleedMode;
	stripsByAsset: Map<string, CardBleedStripUrls>;
	rotated?: boolean;
}) => {
	const cssW = page.pageWidthMm * scale;
	const cssH = page.pageHeightMm * scale;
	const frameStroke = Math.max(1, FRAME_STROKE_MM * scale);
	const expand = bleedMode === 'expand' && page.bleedMm > 0;

	return (
		<Box
			sx={{
				position: 'relative',
				width: px(cssW),
				height: px(cssH),
				flexShrink: 0,
				bgcolor: page.backgroundColor,
				border: '1px solid',
				borderColor: 'divider',
				boxShadow: '0 8px 24px rgba(28, 25, 22, 0.08)',
				overflow: 'hidden',
			}}
		>
			{page.placements.map((placement, index) => {
				const clip = placement.clipBox;
				const fit = rotated ? rotatedPlacementGeometry(placement).fitBox : placement.fitBox;
				const transform = placementTransform(placement);
				const originX =
					(placement.draw.xMm + placement.draw.widthMm / 2 - clip.xMm) *
					scale;
				const originY =
					(placement.draw.yMm + placement.draw.heightMm / 2 - clip.yMm) *
					scale;
				return (
					<Box
						key={`${placement.trim.xMm}-${placement.trim.yMm}-${index}`}
						sx={{
							position: 'absolute',
							left: px(clip.xMm * scale),
							top: px(clip.yMm * scale),
							width: px(clip.widthMm * scale),
							height: px(clip.heightMm * scale),
							overflow: 'hidden',
						}}
					>
						{expand ? (
							<Box
								sx={{
									position: 'absolute',
									inset: 0,
									transform: transform || undefined,
									transformOrigin: `${originX}px ${originY}px`,
								}}
							>
								<ExpandPlacementArt
									placement={placement}
									scale={scale}
									objectFit={objectFit}
									strips={
										placement.asset
											? stripsByAsset.get(placement.asset.id)
											: undefined
									}
									rotated={rotated}
								/>
							</Box>
						) : (
							<Box
								sx={{
									position: 'absolute',
									left: px((fit.xMm - clip.xMm) * scale),
									top: px((fit.yMm - clip.yMm) * scale),
									width: px(fit.widthMm * scale),
									height: px(fit.heightMm * scale),
									transform: transform || undefined,
									transformOrigin: `${originX - (fit.xMm - clip.xMm) * scale}px ${originY - (fit.yMm - clip.yMm) * scale}px`,
								}}
							>
								{placement.asset ? (
									<Box
										component="img"
										src={placement.asset.url}
										alt={placement.asset.fileName}
										sx={{
											width: '100%',
											height: '100%',
											objectFit,
											display: 'block',
											pointerEvents: 'none',
											userSelect: 'none',
										}}
									/>
								) : (
									<Box
										sx={{
											width: '100%',
											height: '100%',
											bgcolor: 'rgba(28, 25, 22, 0.04)',
										}}
									/>
								)}
							</Box>
						)}
					</Box>
				);
			})}
			{page.outerFrame &&
				page.placements.map((placement, index) => (
					<Box
						key={`frame-${placement.trim.xMm}-${placement.trim.yMm}-${index}`}
						sx={{
							position: 'absolute',
							left: px(placement.trim.xMm * scale),
							top: px(placement.trim.yMm * scale),
							width: px(placement.trim.widthMm * scale),
							height: px(placement.trim.heightMm * scale),
							boxSizing: 'border-box',
							border: `${px(frameStroke)} solid ${FRAME_CSS}`,
							pointerEvents: 'none',
						}}
					/>
				))}
			<Box
				component="svg"
				viewBox={`0 0 ${page.pageWidthMm} ${page.pageHeightMm}`}
				sx={{
					position: 'absolute',
					inset: 0,
					width: '100%',
					height: '100%',
					pointerEvents: 'none',
					overflow: 'visible',
				}}
			>
				{page.cutMarks.map((mark, index) => (
					<line
						key={`${mark.x1Mm}-${mark.y1Mm}-${mark.x2Mm}-${mark.y2Mm}-${index}`}
						x1={mark.x1Mm}
						y1={mark.y1Mm}
						x2={mark.x2Mm}
						y2={mark.y2Mm}
						stroke={page.cutMarkColor}
						strokeWidth={CUT_MARK_STROKE_MM}
						strokeLinecap="butt"
					/>
				))}
			</Box>
		</Box>
	);
};

const uniquePreviewAssets = (page: CardsComposedPage | undefined) => {
	const seen = new Set<string>();
	const assets: NonNullable<CardsSheetPlacement['asset']>[] = [];
	if (!page) return assets;
	for (const placement of page.placements) {
		const asset = placement.asset;
		if (!asset || seen.has(asset.id)) continue;
		seen.add(asset.id);
		assets.push(asset);
	}
	return assets;
};

const CardsSheetPreview = ({ pageSize }: { pageSize?: PageSize } = {}) => {
	const { t } = useI18n();
	const [deck] = useCardsDeckAtom();
	const [layout] = useCardsLayoutAtom();
	const [advancedSlots] = useCardsAdvancedSlotsAtom();
	const [activePageSize] = usePageSizeAtom();
	const resolvedPageSize = pageSize ?? activePageSize;
	const viewportRef = useRef<HTMLDivElement>(null);
	const dragRef = useRef<{
		pointerId: number;
		x: number;
		y: number;
		panX: number;
		panY: number;
	} | null>(null);
	const [side, setSide] = useState<PreviewSide>('front');
	const [zoom, setZoom] = useState(1);
	const [pan, setPan] = useState({ x: 0, y: 0 });
	const [dragging, setDragging] = useState(false);
	const zoomRef = useRef(zoom);
	const panRef = useRef(pan);
	zoomRef.current = zoom;
	panRef.current = pan;
	const [stripsByAsset, setStripsByAsset] = useState<
		Map<string, CardBleedStripUrls>
	>(new Map());

	const composition = useMemo(
		() => composeCardsSheets(deck, layout, advancedSlots, resolvedPageSize),
		[deck, layout, advancedSlots, resolvedPageSize]
	);

	const empty = deck.length === 0;
	const viewportSize = useElementSize(viewportRef, empty);
	const bleedMode = normalizeCardBleedMode(layout.bleedMode);
	const imageFit = normalizeCardImageFit(layout.imageFit);
	const rotated = normalizeQuarterTurn(layout.cardRotation) !== 0;

	const firstFront = composition.pages.find(
		(page) => page.sheetIndex === 0 && page.side !== 'back'
	);
	const firstBack = composition.pages.find(
		(page) => page.sheetIndex === 0 && page.side === 'back'
	);
	const showToggle = Boolean(firstBack);
	const activePage =
		showToggle && side === 'back' ? firstBack : firstFront;
	const pageWidthMm = activePage?.pageWidthMm ?? getPortraitPageMm(resolvedPageSize).width;
	const pageHeightMm = activePage?.pageHeightMm ?? getPortraitPageMm(resolvedPageSize).height;
	const fitScale = Math.min(
		Math.max(0.2, (viewportSize.width - 24) / pageWidthMm),
		Math.max(0.2, (viewportSize.height - 24) / pageHeightMm)
	);
	const scale = fitScale * zoom;

	const zoomAt = (nextZoom: number, clientX?: number, clientY?: number) => {
		const clamped = clampPreviewZoom(nextZoom);
		const viewport = viewportRef.current;
		if (
			viewport &&
			clientX != null &&
			clientY != null &&
			Math.abs(clamped - zoom) > 1e-6
		) {
			const rect = viewport.getBoundingClientRect();
			const cx = clientX - rect.left - rect.width / 2;
			const cy = clientY - rect.top - rect.height / 2;
			const ratio = clamped / zoom;
			setPan({
				x: cx - (cx - pan.x) * ratio,
				y: cy - (cy - pan.y) * ratio,
			});
		}
		setZoom(clamped);
		if (clamped === 1 && clientX == null) setPan({ x: 0, y: 0 });
	};

	useEffect(() => {
		const el = viewportRef.current;
		if (!el || empty) return;
		const onWheel = (event: WheelEvent) => {
			event.preventDefault();
			const currentZoom = zoomRef.current;
			const currentPan = panRef.current;
			const direction = event.deltaY < 0 ? 1 : -1;
			const clamped = clampPreviewZoom(
				currentZoom + direction * PREVIEW_ZOOM_STEP
			);
			if (Math.abs(clamped - currentZoom) <= 1e-6) return;
			const rect = el.getBoundingClientRect();
			const cx = event.clientX - rect.left - rect.width / 2;
			const cy = event.clientY - rect.top - rect.height / 2;
			const ratio = clamped / currentZoom;
			setPan({
				x: cx - (cx - currentPan.x) * ratio,
				y: cy - (cy - currentPan.y) * ratio,
			});
			setZoom(clamped);
		};
		el.addEventListener('wheel', onWheel, { passive: false });
		return () => el.removeEventListener('wheel', onWheel);
	}, [empty]);

	useEffect(() => {
		let cancelled = false;
		if (bleedMode !== 'expand' || layout.bleedMm <= 0) {
			setStripsByAsset(new Map());
			return;
		}

		const frontPage = composition.pages.find(
			(page) => page.sheetIndex === 0 && page.side !== 'back'
		);
		const backPage = composition.pages.find(
			(page) => page.sheetIndex === 0 && page.side === 'back'
		);
		const assets = [
			...uniquePreviewAssets(frontPage),
			...uniquePreviewAssets(backPage),
		];
		const unique = new Map(assets.map((asset) => [asset.id, asset]));

		const load = async () => {
			const next = new Map<string, CardBleedStripUrls>();
			for (const asset of unique.values()) {
				try {
					next.set(
						asset.id,
						await buildCardBleedStripUrls(
							asset.url,
							imageFit,
							layout.backgroundColor,
							layout.cardWidthMm,
							layout.cardHeightMm
						)
					);
				} catch (error) {
					console.error(error);
				}
			}
			if (!cancelled) setStripsByAsset(next);
		};

		void load();
		return () => {
			cancelled = true;
		};
	}, [
		bleedMode,
		composition,
		imageFit,
		layout.backgroundColor,
		layout.bleedMm,
		layout.cardHeightMm,
		layout.cardWidthMm,
	]);

	if (empty) {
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
					{t('importCardsToPreview')}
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
			<Stack
				direction="row"
				spacing={1}
				alignItems="center"
				justifyContent="space-between"
				flexWrap="wrap"
				useFlexGap
			>
				{showToggle ? (
					<ToggleButtonGroup
						exclusive
						size="small"
						value={side}
						onChange={(_event, next: PreviewSide | null) => {
							if (next) setSide(next);
						}}
						aria-label={t('previewSheetSide')}
					>
						<ToggleButton value="front">
							<HelpLabel
								label={t('front')}
								help={t('frontHelp')}
							/>
						</ToggleButton>
						<ToggleButton value="back">
							<HelpLabel
								label={t('back')}
								help={t('backHelp')}
							/>
						</ToggleButton>
					</ToggleButtonGroup>
				) : (
					<Box />
				)}
				<Stack direction="row" spacing={0.5} alignItems="center">
					<IconButton
						size="small"
						aria-label={t('zoomOut')}
						disabled={zoom <= PREVIEW_ZOOM_MIN}
						onClick={() => zoomAt(zoom - PREVIEW_ZOOM_STEP)}
					>
						<ZoomOutOutlinedIcon fontSize="small" />
					</IconButton>
					<Typography
						variant="caption"
						sx={{ minWidth: 44, textAlign: 'center', fontWeight: 700 }}
					>
						{Math.round(zoom * 100)}%
					</Typography>
					<IconButton
						size="small"
						aria-label={t('zoomIn')}
						disabled={zoom >= PREVIEW_ZOOM_MAX}
						onClick={() => zoomAt(zoom + PREVIEW_ZOOM_STEP)}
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
			</Stack>
			<Box
				ref={viewportRef}
				onPointerDown={(event) => {
					if (event.button !== 0) return;
					event.currentTarget.setPointerCapture(event.pointerId);
					dragRef.current = {
						pointerId: event.pointerId,
						x: event.clientX,
						y: event.clientY,
						panX: pan.x,
						panY: pan.y,
					};
					setDragging(true);
				}}
				onPointerMove={(event) => {
					const drag = dragRef.current;
					if (!drag || drag.pointerId !== event.pointerId) return;
					setPan({
						x: drag.panX + (event.clientX - drag.x),
						y: drag.panY + (event.clientY - drag.y),
					});
				}}
				onPointerUp={(event) => {
					if (dragRef.current?.pointerId !== event.pointerId) return;
					dragRef.current = null;
					setDragging(false);
				}}
				onPointerCancel={() => {
					dragRef.current = null;
					setDragging(false);
				}}
				sx={{
					flex: 1,
					minHeight: { xs: 280, md: 0 },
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
				{activePage ? (
					<Box
						sx={{
							position: 'absolute',
							left: '50%',
							top: '50%',
							transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px))`,
						}}
					>
						<SheetPage
							page={activePage}
							scale={scale}
							objectFit={cssObjectFitForImageFit(imageFit)}
							bleedMode={bleedMode}
							stripsByAsset={stripsByAsset}
							rotated={rotated}
						/>
					</Box>
				) : (
					<Typography
						variant="body2"
						color="text.secondary"
						sx={{ p: 2 }}
					>
						{t('sheetPreviewUnavailable')}
					</Typography>
				)}
			</Box>
		</Box>
	);
};

export default CardsSheetPreview;
