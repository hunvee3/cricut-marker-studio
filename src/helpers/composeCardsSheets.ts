import type {
	CardBleedMode,
	CardImageAsset,
	CardImageFit,
	CardSlotRect,
	CardsLayoutSettings,
	CardsPageLayout,
	DuplexFlip,
} from '../cards/types';
import {
	applyBackTransform,
	mirrorBackSlotsForLongEdge,
	mirrorBackSlotsForShortEdge,
	type TransformedBackRect,
} from './applyBackTransform';
import { nonNegativeMm } from './cardSizes';
import {
	computeCardCutMarks,
	normalizeCutMarkColor,
	type CardCutMarkPrimitive,
} from './cardCutMarks';
import {
	computeCardsSheetLayouts,
	resolvedGridCounts,
} from './computeCardsLayout';
import { pairCardFaces, type PairedCardFace } from './pairCardFaces';
import type { QuarterTurn } from './quarterTurn';
import { normalizeQuarterTurn } from './quarterTurn';
import type { PageSize } from './pageSize';

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const ROW_EPS_MM = 0.5;

export type CardsSheetSide = 'front' | 'back' | 'combined';

export type CardsSheetPlacement = {
	trim: CardSlotRect;
	draw: TransformedBackRect;
	bleedMm: number;
	asset: CardImageAsset | null;
	mirrorX: boolean;
	mirrorY: boolean;
	cardRotationDeg: QuarterTurn;
	/** Full trim-plus-bleed box used to place the artwork. */
	fitBox: CardSlotRect;
	/** Visible bleed box, limited so neighbouring cards do not overlap. */
	clipBox: CardSlotRect;
};

export type CardsComposedPage = {
	pageWidthMm: number;
	pageHeightMm: number;
	backgroundColor: string;
	outerFrame: boolean;
	cutMarkColor: string;
	bleedMm: number;
	side: CardsSheetSide;
	sheetIndex: number;
	placements: CardsSheetPlacement[];
	cutMarks: CardCutMarkPrimitive[];
};

export type CardsSheetComposition = {
	pages: CardsComposedPage[];
	frontCount: number;
	usesBacks: boolean;
	facesPerPage: number;
	sheetCount: number;
};

export const normalizeBackgroundColor = (value: string): string => {
	const trimmed = value.trim();
	if (!HEX_COLOR.test(trimmed)) return '#ffffff';
	if (trimmed.length === 4) {
		const r = trimmed[1];
		const g = trimmed[2];
		const b = trimmed[3];
		return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
	}
	return trimmed.toLowerCase();
};

export const hexToRgb01 = (
	value: string
): { r: number; g: number; b: number } => {
	const hex = normalizeBackgroundColor(value).slice(1);
	return {
		r: Number.parseInt(hex.slice(0, 2), 16) / 255,
		g: Number.parseInt(hex.slice(2, 4), 16) / 255,
		b: Number.parseInt(hex.slice(4, 6), 16) / 255,
	};
};

const NEIGHBOR_EPS_MM = 0.05;

const rangesOverlap = (
	a0: number,
	a1: number,
	b0: number,
	b1: number
): boolean => a0 < b1 - NEIGHBOR_EPS_MM && b0 < a1 - NEIGHBOR_EPS_MM;

const sameRect = (a: CardSlotRect, b: CardSlotRect): boolean =>
	Math.abs(a.xMm - b.xMm) <= NEIGHBOR_EPS_MM &&
	Math.abs(a.yMm - b.yMm) <= NEIGHBOR_EPS_MM &&
	Math.abs(a.widthMm - b.widthMm) <= NEIGHBOR_EPS_MM &&
	Math.abs(a.heightMm - b.heightMm) <= NEIGHBOR_EPS_MM;

const allowedBleedTowardNeighbors = (
	trim: CardSlotRect,
	bleedMm: number,
	neighbors: readonly CardSlotRect[]
): { left: number; right: number; top: number; bottom: number } => {
	let left = bleedMm;
	let right = bleedMm;
	let top = bleedMm;
	let bottom = bleedMm;
	const trimRight = trim.xMm + trim.widthMm;
	const trimBottom = trim.yMm + trim.heightMm;

	for (const other of neighbors) {
		if (sameRect(trim, other)) continue;
		const otherRight = other.xMm + other.widthMm;
		const otherBottom = other.yMm + other.heightMm;
		const verticalOverlap = rangesOverlap(
			trim.yMm,
			trimBottom,
			other.yMm,
			otherBottom
		);
		const horizontalOverlap = rangesOverlap(
			trim.xMm,
			trimRight,
			other.xMm,
			otherRight
		);

		if (verticalOverlap && other.xMm >= trimRight - NEIGHBOR_EPS_MM) {
			const gap = other.xMm - trimRight;
			right = Math.min(right, Math.max(0, gap / 2));
		}
		if (verticalOverlap && otherRight <= trim.xMm + NEIGHBOR_EPS_MM) {
			const gap = trim.xMm - otherRight;
			left = Math.min(left, Math.max(0, gap / 2));
		}
		if (horizontalOverlap && other.yMm >= trimBottom - NEIGHBOR_EPS_MM) {
			const gap = other.yMm - trimBottom;
			bottom = Math.min(bottom, Math.max(0, gap / 2));
		}
		if (horizontalOverlap && otherBottom <= trim.yMm + NEIGHBOR_EPS_MM) {
			const gap = trim.yMm - otherBottom;
			top = Math.min(top, Math.max(0, gap / 2));
		}
	}

	return { left, right, top, bottom };
};

export const bleedBox = (
	trim: CardSlotRect,
	bleedMm: number,
	pageWidthMm: number,
	pageHeightMm: number
): CardSlotRect => {
	const bleed = nonNegativeMm(bleedMm);
	const left = Math.max(0, trim.xMm - bleed);
	const top = Math.max(0, trim.yMm - bleed);
	const right = Math.min(pageWidthMm, trim.xMm + trim.widthMm + bleed);
	const bottom = Math.min(pageHeightMm, trim.yMm + trim.heightMm + bleed);
	return {
		xMm: left,
		yMm: top,
		widthMm: Math.max(0, right - left),
		heightMm: Math.max(0, bottom - top),
	};
};

/** Bleed box that stops halfway across the gap toward neighbouring cards. */
export const visibleBleedBox = (
	trim: CardSlotRect,
	bleedMm: number,
	pageWidthMm: number,
	pageHeightMm: number,
	neighbors: readonly CardSlotRect[]
): CardSlotRect => {
	const bleed = nonNegativeMm(bleedMm);
	const allowed = allowedBleedTowardNeighbors(trim, bleed, neighbors);
	const left = Math.max(0, trim.xMm - allowed.left);
	const top = Math.max(0, trim.yMm - allowed.top);
	const right = Math.min(pageWidthMm, trim.xMm + trim.widthMm + allowed.right);
	const bottom = Math.min(
		pageHeightMm,
		trim.yMm + trim.heightMm + allowed.bottom
	);
	return {
		xMm: left,
		yMm: top,
		widthMm: Math.max(0, right - left),
		heightMm: Math.max(0, bottom - top),
	};
};

const IMAGE_FITS: readonly CardImageFit[] = ['stretch', 'crop', 'fit'];

export const isCardImageFit = (value: string): value is CardImageFit =>
	IMAGE_FITS.includes(value as CardImageFit);

export const normalizeCardImageFit = (value: unknown): CardImageFit =>
	typeof value === 'string' && isCardImageFit(value) ? value : 'stretch';

const BLEED_MODES: readonly CardBleedMode[] = ['scale', 'expand'];

export const isCardBleedMode = (value: string): value is CardBleedMode =>
	BLEED_MODES.includes(value as CardBleedMode);

export const normalizeCardBleedMode = (value: unknown): CardBleedMode =>
	typeof value === 'string' && isCardBleedMode(value) ? value : 'scale';

const DUPLEX_FLIPS: readonly DuplexFlip[] = ['long-edge', 'short-edge', 'none'];

export const isDuplexFlip = (value: string): value is DuplexFlip =>
	DUPLEX_FLIPS.includes(value as DuplexFlip);

export const normalizeDuplexFlip = (value: unknown): DuplexFlip =>
	typeof value === 'string' && isDuplexFlip(value) ? value : 'long-edge';

export const cssObjectFitForImageFit = (
	fit: CardImageFit
): 'fill' | 'cover' | 'contain' => {
	if (fit === 'crop') return 'cover';
	if (fit === 'fit') return 'contain';
	return 'fill';
};

export const svgPreserveAspectRatioForImageFit = (fit: CardImageFit): string => {
	if (fit === 'crop') return 'xMidYMid slice';
	if (fit === 'fit') return 'xMidYMid meet';
	return 'none';
};

const scaleFitRect = (
	imageWidth: number,
	imageHeight: number,
	box: CardSlotRect,
	scale: number
): CardSlotRect => {
	const widthMm = imageWidth * scale;
	const heightMm = imageHeight * scale;
	return {
		xMm: box.xMm + (box.widthMm - widthMm) / 2,
		yMm: box.yMm + (box.heightMm - heightMm) / 2,
		widthMm,
		heightMm,
	};
};

/** Place `image` into `box` using stretch, crop, or fit. Overflow is clipped by the caller. */
export const fitImageRect = (
	imageWidth: number,
	imageHeight: number,
	box: CardSlotRect,
	fit: CardImageFit = 'stretch'
): CardSlotRect => {
	if (
		!(imageWidth > 0) ||
		!(imageHeight > 0) ||
		!(box.widthMm > 0) ||
		!(box.heightMm > 0) ||
		fit === 'stretch'
	) {
		return { ...box };
	}
	const scale =
		fit === 'crop'
			? Math.max(box.widthMm / imageWidth, box.heightMm / imageHeight)
			: Math.min(box.widthMm / imageWidth, box.heightMm / imageHeight);
	return scaleFitRect(imageWidth, imageHeight, box, scale);
};

/** Cover-fit `image` into `box`. Overflow is clipped by the caller. */
export const coverFitRect = (
	imageWidth: number,
	imageHeight: number,
	box: CardSlotRect
): CardSlotRect => fitImageRect(imageWidth, imageHeight, box, 'crop');

export const inferSlotColumns = (slots: readonly CardSlotRect[]): number => {
	if (slots.length === 0) return 1;
	const rows: CardSlotRect[][] = [];
	const ordered = [...slots].sort((a, b) => a.yMm - b.yMm || a.xMm - b.xMm);
	for (const slot of ordered) {
		const row = rows.find(
			(candidate) => Math.abs(candidate[0].yMm - slot.yMm) <= ROW_EPS_MM
		);
		if (row) row.push(slot);
		else rows.push([slot]);
	}
	return Math.max(1, ...rows.map((row) => row.length));
};

export const facesPerCardsPage = (
	settings: CardsLayoutSettings,
	page: CardsPageLayout
): number => {
	if (settings.layoutMode === 'gutterfold') {
		return Math.floor(page.slots.length / 2);
	}
	if (settings.layoutMode === 'stacked') return 1;
	return page.slots.length;
};

const columnsForMirror = (
	settings: CardsLayoutSettings,
	slots: readonly CardSlotRect[],
	pageSize: PageSize = 'A4'
): number => {
	if (settings.layoutMode === 'stacked') return 1;
	if (settings.layoutMode === 'advanced') return inferSlotColumns(slots);
	return Math.max(1, resolvedGridCounts(settings, pageSize).cols);
};

const identityDraw = (slot: CardSlotRect, rotationDeg: number): TransformedBackRect => ({
	xMm: slot.xMm,
	yMm: slot.yMm,
	widthMm: slot.widthMm,
	heightMm: slot.heightMm,
	rotationDeg: rotationDeg,
});

const gutterfoldBackDraw = (
	slot: CardSlotRect,
	settings: CardsLayoutSettings,
	cardRotationDeg: QuarterTurn
): TransformedBackRect => {
	const r = normalizeQuarterTurn((540 - cardRotationDeg) % 360);
	const aligned = applyBackTransform(slot, settings);
	return {
		...aligned,
		rotationDeg: aligned.rotationDeg + r,
	};
};

const emptyBox = (slot: CardSlotRect): CardSlotRect => ({
	xMm: slot.xMm,
	yMm: slot.yMm,
	widthMm: slot.widthMm,
	heightMm: slot.heightMm,
});

const placeFront = (
	slot: CardSlotRect,
	asset: CardImageAsset | null,
	bleedMm: number,
	cardRotationDeg: QuarterTurn
): CardsSheetPlacement => ({
	trim: slot,
	draw: identityDraw(slot, cardRotationDeg),
	bleedMm,
	asset,
	mirrorX: false,
	mirrorY: false,
	fitBox: emptyBox(slot),
	clipBox: emptyBox(slot),
	cardRotationDeg,
});

const placeDuplexBack = (
	slot: CardSlotRect,
	asset: CardImageAsset | null,
	settings: CardsLayoutSettings,
	bleedMm: number
): CardsSheetPlacement => {
	const flip = normalizeDuplexFlip(settings.duplexFlip);
	const r = normalizeQuarterTurn(settings.cardRotation);
	let cardRotationDeg: QuarterTurn;
	if (flip === 'long-edge') {
		cardRotationDeg = normalizeQuarterTurn((360 - r) % 360);
	} else {
		cardRotationDeg = r;
	}
	const aligned = applyBackTransform(slot, settings);
	return {
		trim: slot,
		draw: { ...aligned, rotationDeg: cardRotationDeg + aligned.rotationDeg },
		bleedMm,
		asset,
		mirrorX: false,
		mirrorY: flip === 'short-edge',
		fitBox: emptyBox(slot),
		clipBox: emptyBox(slot),
		cardRotationDeg,
	};
};

const placeGutterfoldBack = (
	slot: CardSlotRect,
	asset: CardImageAsset | null,
	settings: CardsLayoutSettings,
	bleedMm: number
): CardsSheetPlacement => {
	const r = normalizeQuarterTurn(settings.cardRotation);
	return {
		trim: slot,
		draw: gutterfoldBackDraw(slot, settings, r),
		bleedMm,
		asset,
		mirrorX: false,
		mirrorY: false,
		fitBox: emptyBox(slot),
		clipBox: emptyBox(slot),
		cardRotationDeg: normalizeQuarterTurn((540 - r) % 360),
	};
};

const withBleedBoxes = (
	placements: CardsSheetPlacement[],
	pageWidthMm: number,
	pageHeightMm: number
): CardsSheetPlacement[] => {
	const neighbors = placements.map((placement) => placement.draw);
	return placements.map((placement) => ({
		...placement,
		fitBox: bleedBox(
			placement.draw,
			placement.bleedMm,
			pageWidthMm,
			pageHeightMm
		),
		clipBox: visibleBleedBox(
			placement.draw,
			placement.bleedMm,
			pageWidthMm,
			pageHeightMm,
			neighbors
		),
	}));
};

const cutMarksFor = (
	page: CardsPageLayout,
	slots: readonly CardSlotRect[],
	settings: CardsLayoutSettings
): CardCutMarkPrimitive[] =>
	computeCardCutMarks({
		pageWidthMm: page.pageWidthMm,
		pageHeightMm: page.pageHeightMm,
		slots,
		style: settings.cutMarks,
	});

const pageShell = (
	page: CardsPageLayout,
	settings: CardsLayoutSettings,
	side: CardsSheetSide,
	sheetIndex: number,
	placements: CardsSheetPlacement[],
	markSlots: readonly CardSlotRect[]
): CardsComposedPage => ({
	pageWidthMm: page.pageWidthMm,
	pageHeightMm: page.pageHeightMm,
	backgroundColor: normalizeBackgroundColor(settings.backgroundColor),
	outerFrame: Boolean(settings.outerFrame),
	cutMarkColor: normalizeCutMarkColor(settings.cutMarkColor),
	bleedMm: nonNegativeMm(settings.bleedMm),
	side,
	sheetIndex,
	placements,
	cutMarks: cutMarksFor(page, markSlots, settings),
});

const faceSlice = (
	faces: readonly PairedCardFace[],
	sheetIndex: number,
	perPage: number
): PairedCardFace[] => {
	if (perPage <= 0) return [];
	const start = sheetIndex * perPage;
	return faces.slice(start, start + perPage);
};

/**
 * Pair the deck, paginate with `computeCardsSheetLayouts`, and assign artwork
 * to trim slots for every printable page (front, then matching back).
 */
export const composeCardsSheets = (
	deck: Parameters<typeof pairCardFaces>[0],
	settings: CardsLayoutSettings,
	advancedSlots?: readonly CardSlotRect[],
	pageSize: PageSize = 'A4'
): CardsSheetComposition => {
	const paired = pairCardFaces(
		deck,
		settings.duplexMode,
		settings.sharedBack
	);
	const layouts = computeCardsSheetLayouts(
		settings,
		paired.frontCount,
		advancedSlots,
		pageSize
	);
	const first = layouts[0];
	const perPage = first ? facesPerCardsPage(settings, first) : 0;
	const bleedMm = nonNegativeMm(settings.bleedMm);
	const gutterfold = settings.layoutMode === 'gutterfold';
	const pages: CardsComposedPage[] = [];

	layouts.forEach((page, sheetIndex) => {
		const faces = faceSlice(paired.faces, sheetIndex, perPage);

		if (gutterfold) {
			const frontSlots = page.slots.slice(0, perPage);
			const backSlots = page.slots.slice(perPage);
			const placements: CardsSheetPlacement[] = [];
			frontSlots.forEach((slot, index) => {
				placements.push(
					placeFront(slot, faces[index]?.front ?? null, bleedMm, normalizeQuarterTurn(settings.cardRotation))
				);
			});
			if (paired.usesBacks) {
				backSlots.forEach((slot, index) => {
					placements.push(
						placeGutterfoldBack(
							slot,
							faces[index]?.back ?? null,
							settings,
							bleedMm
						)
					);
				});
			}
			pages.push(
				pageShell(
					page,
					settings,
					'combined',
					sheetIndex,
					withBleedBoxes(placements, page.pageWidthMm, page.pageHeightMm),
					page.slots
				)
			);
			return;
		}

		const frontPlacements = withBleedBoxes(
			page.slots.map((slot, index) =>
				placeFront(slot, faces[index]?.front ?? null, bleedMm, normalizeQuarterTurn(settings.cardRotation))
			),
			page.pageWidthMm,
			page.pageHeightMm
		);
		pages.push(
			pageShell(
				page,
				settings,
				'front',
				sheetIndex,
				frontPlacements,
				page.slots
			)
		);

		if (!paired.usesBacks) return;

		const cols = columnsForMirror(settings, page.slots, pageSize);
		const flip = normalizeDuplexFlip(settings.duplexFlip);
		const mirrored =
			flip === 'short-edge'
				? mirrorBackSlotsForShortEdge(page.slots, cols)
				: flip === 'none'
					? page.slots.slice()
					: mirrorBackSlotsForLongEdge(page.slots, cols);
		const backPlacements = withBleedBoxes(
			mirrored.map((slot, index) =>
				placeDuplexBack(slot, faces[index]?.back ?? null, settings, bleedMm)
			),
			page.pageWidthMm,
			page.pageHeightMm
		);
		pages.push(
			pageShell(
				page,
				settings,
				'back',
				sheetIndex,
				backPlacements,
				mirrored
			)
		);
	});

	return {
		pages,
		frontCount: paired.frontCount,
		usesBacks: paired.usesBacks,
		facesPerPage: perPage,
		sheetCount: layouts.length,
	};
};

export default composeCardsSheets;
