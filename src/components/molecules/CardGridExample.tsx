import { Box, Typography } from '@mui/material';
import { useEffect, useMemo, useRef, useState } from 'react';
import { accents } from '../../theme/accents';
import { useCardsAdvancedSlotsAtom } from '../../store/atoms/cardsAdvancedSlotsAtom';
import { useCardsDeckAtom } from '../../store/atoms/cardsDeckAtom';
import { useCardsLayoutAtom } from '../../store/atoms/cardsLayoutAtom';
import { usePageSizeAtom } from '../../store/atoms/preferencesAtom';
import type { CardImageAsset, CardSlotRect } from '../../cards/types';
import { nonNegativeMm } from '../../helpers/cardSizes';
import {
	composeCardsSheets,
	facesPerCardsPage,
	normalizeCardImageFit,
	svgPreserveAspectRatioForImageFit,
} from '../../helpers/composeCardsSheets';
import {
	computeCardsLayout,
	resolveGutterfoldRows,
	resolvedGridCounts,
} from '../../helpers/computeCardsLayout';
import { normalizeQuarterTurn, type QuarterTurn } from '../../helpers/quarterTurn';
import { pairCardFaces, type PairedCardFace } from '../../helpers/pairCardFaces';
import { useI18n } from '../../i18n/useI18n';
const PAGE_MAX_HEIGHT_PX = 260;
const LARGE_PAGE_MAX_HEIGHT_PX = 640;

const slotFitsPage = (
	slot: CardSlotRect,
	pageWidthMm: number,
	pageHeightMm: number
): boolean =>
	slot.xMm >= -0.05 &&
	slot.yMm >= -0.05 &&
	slot.xMm + slot.widthMm <= pageWidthMm + 0.05 &&
	slot.yMm + slot.heightMm <= pageHeightMm + 0.05;

type GapBand = { xMm: number; yMm: number; widthMm: number; heightMm: number };

const gapBands = (
	slots: CardSlotRect[],
	gapXMm: number,
	gapYMm: number
): GapBand[] => {
	if (slots.length < 2) return [];
	const bands: GapBand[] = [];
	const seen = new Set<string>();

	const pushBand = (band: GapBand) => {
		const key = `${band.xMm.toFixed(2)}:${band.yMm.toFixed(2)}:${band.widthMm.toFixed(2)}:${band.heightMm.toFixed(2)}`;
		if (seen.has(key)) return;
		seen.add(key);
		bands.push(band);
	};

	for (const slot of slots) {
		if (gapXMm > 0) {
			const right = slots
				.filter(
					(other) =>
						Math.abs(other.yMm - slot.yMm) < 0.2 &&
						other.xMm > slot.xMm + slot.widthMm - 0.05
				)
				.sort((a, b) => a.xMm - b.xMm)[0];
			if (right) {
				pushBand({
					xMm: slot.xMm + slot.widthMm,
					yMm: slot.yMm,
					widthMm: Math.max(gapXMm, right.xMm - (slot.xMm + slot.widthMm)),
					heightMm: slot.heightMm,
				});
			}
		}
		if (gapYMm > 0) {
			const below = slots
				.filter(
					(other) =>
						Math.abs(other.xMm - slot.xMm) < 0.2 &&
						other.yMm > slot.yMm + slot.heightMm - 0.05
				)
				.sort((a, b) => a.yMm - b.yMm)[0];
			if (below) {
				pushBand({
					xMm: slot.xMm,
					yMm: slot.yMm + slot.heightMm,
					widthMm: slot.widthMm,
					heightMm: Math.max(gapYMm, below.yMm - (slot.yMm + slot.heightMm)),
				});
			}
		}
	}

	return bands;
};

const faceForSlot = (
	index: number,
	perPage: number,
	layoutMode: string,
	usesBacks: boolean,
	faces: PairedCardFace[]
): { face: PairedCardFace | null; asset: CardImageAsset | null; filled: boolean } => {
	if (layoutMode === 'gutterfold') {
		const faceIndex = perPage > 0 ? index % perPage : index;
		const face = faces[faceIndex] ?? null;
		const isBack = index >= perPage;
		if (isBack && !usesBacks) {
			return { face: null, asset: null, filled: false };
		}
		return {
			face,
			asset: isBack ? face?.back ?? null : face?.front ?? null,
			filled: Boolean(face),
		};
	}

	const face = faces[index] ?? null;
	return { face, asset: face?.front ?? null, filled: Boolean(face) };
};

const CardFace = ({
	slot,
	asset,
	filled,
	index,
	preserveAspectRatio,
	rotationDeg,
}: {
	slot: CardSlotRect;
	asset: CardImageAsset | null;
	filled: boolean;
	index: number;
	preserveAspectRatio: string;
	rotationDeg: QuarterTurn;
}) => {
	const cx = slot.xMm + slot.widthMm / 2;
	const cy = slot.yMm + slot.heightMm / 2;
	const clipId = `card-grid-clip-${index}`;
	const badge = Math.min(7.5, slot.widthMm * 0.2);

	let imgX: number;
	let imgY: number;
	let imgW: number;
	let imgH: number;

	if (rotationDeg === 90 || rotationDeg === 270) {
		imgW = slot.heightMm;
		imgH = slot.widthMm;
		imgX = cx - imgW / 2;
		imgY = cy - imgH / 2;
	} else {
		imgX = slot.xMm;
		imgY = slot.yMm;
		imgW = slot.widthMm;
		imgH = slot.heightMm;
	}

	return (
		<g>
			<defs>
				<clipPath id={clipId}>
					<rect
						x={slot.xMm}
						y={slot.yMm}
						width={slot.widthMm}
						height={slot.heightMm}
					/>
				</clipPath>
			</defs>
			{filled && asset?.url ? (
				<g clipPath={`url(#${clipId})`}>
					<image
						href={asset.url}
						x={imgX}
						y={imgY}
						width={imgW}
						height={imgH}
						preserveAspectRatio={preserveAspectRatio}
						transform={rotationDeg !== 0 ? `rotate(${rotationDeg} ${cx} ${cy})` : undefined}
					/>
				</g>
			) : (
				<rect
					x={slot.xMm}
					y={slot.yMm}
					width={slot.widthMm}
					height={slot.heightMm}
					fill={filled ? accents.main.soft : 'rgba(27, 58, 75, 0.03)'}
				/>
			)}
			<rect
				x={slot.xMm}
				y={slot.yMm}
				width={slot.widthMm}
				height={slot.heightMm}
				fill="none"
				stroke={filled ? accents.main.accent : 'rgba(27, 58, 75, 0.35)'}
				strokeWidth={filled ? 0.45 : 0.35}
				strokeDasharray={filled ? undefined : '1.6 1.2'}
			/>
			{filled && (
				<>
					<circle
						cx={slot.xMm + badge * 0.85}
						cy={slot.yMm + badge * 0.85}
						r={badge * 0.62}
						fill={accents.main.accent}
					/>
					<text
						x={slot.xMm + badge * 0.85}
						y={slot.yMm + badge * 0.85}
						textAnchor="middle"
						dominantBaseline="middle"
						fill="#ffffff"
						fontSize={badge * 0.85}
						fontWeight={700}
					>
						{index + 1}
					</text>
				</>
			)}
		</g>
	);
};

const CardGridExample = ({ large = false }: { large?: boolean }) => {
	const { t } = useI18n();
	const [deck] = useCardsDeckAtom();
	const [layout] = useCardsLayoutAtom();
	const [advancedSlots] = useCardsAdvancedSlotsAtom();
	const [pageSize] = usePageSizeAtom();
	const frameRef = useRef<HTMLDivElement>(null);
	const [frameSize, setFrameSize] = useState({
		width: large ? 520 : 280,
		height: large ? 560 : PAGE_MAX_HEIGHT_PX,
	});

	useEffect(() => {
		const el = frameRef.current;
		if (!el) return;

		const update = () => {
			const width = el.clientWidth;
			const height = el.clientHeight;
			if (width > 0 || height > 0) {
				setFrameSize({
					width: width > 0 ? width : large ? 520 : 280,
					height: height > 0 ? height : large ? 560 : PAGE_MAX_HEIGHT_PX,
				});
			}
		};

		update();
		const observer = new ResizeObserver(update);
		observer.observe(el);
		return () => observer.disconnect();
	}, [large, layout.layoutMode]);

	const example = useMemo(() => {
		const page = computeCardsLayout(layout, advancedSlots, pageSize);
		const paired = pairCardFaces(deck, layout.duplexMode, layout.sharedBack);
		const composition = composeCardsSheets(deck, layout, advancedSlots, pageSize);
		const perPage = facesPerCardsPage(layout, page);
		const counts = resolvedGridCounts(layout, pageSize);
		const rows =
			layout.layoutMode === 'gutterfold'
				? resolveGutterfoldRows(layout, pageSize).rows
				: counts.rows;
		const cols = counts.cols;
		const gapXMm = nonNegativeMm(layout.gapXMm);
		const gapYMm = nonNegativeMm(layout.gapYMm);
		const filledCount = Math.min(paired.frontCount, perPage);
		const fits = page.slots.every((slot) =>
			slotFitsPage(slot, page.pageWidthMm, page.pageHeightMm)
		);

		return {
			page,
			rows,
			cols,
			gapXMm,
			gapYMm,
			perPage,
			frontCount: paired.frontCount,
			filledCount,
			sheetCount: composition.sheetCount,
			fits,
			faces: paired.faces,
			usesBacks: paired.usesBacks,
			gaps: gapBands(page.slots, gapXMm, gapYMm),
		};
	}, [advancedSlots, deck, layout, pageSize]);

	const availableWidth = Math.max(160, frameSize.width);
	const maxHeight = large
		? Math.max(LARGE_PAGE_MAX_HEIGHT_PX, frameSize.height - 8)
		: PAGE_MAX_HEIGHT_PX;
	const availableHeight = large
		? Math.max(280, Math.min(maxHeight, frameSize.height || LARGE_PAGE_MAX_HEIGHT_PX))
		: PAGE_MAX_HEIGHT_PX;
	const scale = Math.min(
		availableWidth / example.page.pageWidthMm,
		availableHeight / example.page.pageHeightMm
	);
	const cssW = example.page.pageWidthMm * scale;
	const cssH = example.page.pageHeightMm * scale;

	const gridLabel =
		layout.layoutMode === 'stacked'
			? t('oneCardPerSheet')
			: layout.layoutMode === 'advanced'
				? t(
						example.page.slots.length === 1
							? 'advancedSlotCount'
							: 'advancedSlotCountPlural',
						{ count: example.page.slots.length }
					)
				: `${t(example.cols === 1 ? 'columnCount' : 'columnCountPlural', {
						count: example.cols,
					})} × ${t(example.rows === 1 ? 'rowCount' : 'rowCountPlural', {
						count: example.rows,
					})}`;

	const cardCountLabel = t(
		example.frontCount === 1 ? 'printableFront' : 'printableFrontPlural',
		{ count: example.frontCount }
	);
	const fillLabel =
		example.frontCount === 0
			? t('noCardsEmptySlots')
			: example.frontCount <= example.perPage
				? t('cardsFillSlots', {
						cards: cardCountLabel,
						filled: example.filledCount,
						slots: example.perPage,
					})
				: t('cardsContinueSheets', {
						cards: cardCountLabel,
						sheets: example.sheetCount,
					});

	return (
		<Box
			sx={{
				width: '100%',
				display: 'flex',
				flexDirection: 'column',
				minHeight: large ? { xs: 320, md: 520 } : undefined,
			}}
		>
			<Typography
				variant="subtitle2"
				sx={{ fontWeight: 700, color: accents.main.accent, mb: 0.75 }}
			>
				{t('gridExample')}
			</Typography>
			<Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
				{t('perSheetGap', {
					grid: gridLabel,
					count: example.perPage,
					x: example.gapXMm,
					y: example.gapYMm,
				})}
			</Typography>
			<Box
				ref={frameRef}
				sx={{
					width: '100%',
					flex: large ? 1 : undefined,
					minHeight: large ? { xs: 280, md: 460 } : undefined,
					display: 'flex',
					justifyContent: 'center',
					alignItems: 'center',
					py: 0.5,
				}}
			>
				<Box
					component="svg"
					role="img"
					aria-label={t('gridExampleAria')}
					viewBox={`0 0 ${example.page.pageWidthMm} ${example.page.pageHeightMm}`}
					sx={{
						width: `${cssW}px`,
						height: `${cssH}px`,
						bgcolor: layout.backgroundColor || '#ffffff',
						border: '1px solid',
						borderColor: 'divider',
						boxShadow: '0 6px 18px rgba(28, 25, 22, 0.08)',
						display: 'block',
					}}
				>
					<rect
						x={0}
						y={0}
						width={example.page.pageWidthMm}
						height={example.page.pageHeightMm}
						fill={layout.backgroundColor || '#ffffff'}
					/>
					{example.gaps.map((gap) => (
						<rect
							key={`${gap.xMm}-${gap.yMm}-${gap.widthMm}-${gap.heightMm}`}
							x={gap.xMm}
							y={gap.yMm}
							width={gap.widthMm}
							height={gap.heightMm}
							fill="rgba(184, 92, 56, 0.28)"
						/>
					))}
					{example.page.slots.map((slot, index) => {
						const r = normalizeQuarterTurn(layout.cardRotation);
						const rotationDeg: QuarterTurn = layout.layoutMode === 'gutterfold' && index >= example.perPage ? normalizeQuarterTurn((r + 180) % 360) : r;
						const placed = faceForSlot(
							index,
							example.perPage,
							layout.layoutMode,
							example.usesBacks,
							example.faces
						);
						return (
							<CardFace
								key={`${slot.xMm}-${slot.yMm}-${index}`}
								slot={slot}
								asset={placed.asset}
								filled={placed.filled}
								index={index}
								preserveAspectRatio={svgPreserveAspectRatioForImageFit(
									normalizeCardImageFit(layout.imageFit)
								)}
								rotationDeg={rotationDeg}
							/>
						);
					})}
				</Box>
			</Box>
			<Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
				{fillLabel}
			</Typography>
			{!example.fits && (
				<Typography variant="body2" sx={{ mt: 0.5, color: accents.cut.accent }}>
					{t('gridDoesNotFit')}
				</Typography>
			)}
		</Box>
	);
};

export default CardGridExample;
