import type {
	CardImageAsset,
	CardSlotRect,
	CardsLayoutSettings,
	CardsPageLayout,
} from '../cards/types';
import {
	applyBackTransform,
	mirrorBackSlotsForLongEdge,
	type TransformedBackRect,
} from './applyBackTransform';
import { nonNegativeMm } from './cardSizes';
import {
	computeCardCutMarks,
	type CardCutMarkPrimitive,
} from './cardCutMarks';
import {
	computeCardsSheetLayouts,
	resolvedGridCounts,
} from './computeCardsLayout';
import { pairCardFaces, type PairedCardFace } from './pairCardFaces';

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const ROW_EPS_MM = 0.5;

export type CardsSheetSide = 'front' | 'back' | 'combined';

export type CardsSheetPlacement = {
	trim: CardSlotRect;
	draw: TransformedBackRect;
	bleedMm: number;
	asset: CardImageAsset | null;
	mirrorX: boolean;
};

export type CardsComposedPage = {
	pageWidthMm: number;
	pageHeightMm: number;
	backgroundColor: string;
	outerFrame: boolean;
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

/** Cover-fit `image` into `box`. Overflow is clipped by the caller. */
export const coverFitRect = (
	imageWidth: number,
	imageHeight: number,
	box: CardSlotRect
): CardSlotRect => {
	if (
		!(imageWidth > 0) ||
		!(imageHeight > 0) ||
		!(box.widthMm > 0) ||
		!(box.heightMm > 0)
	) {
		return { ...box };
	}
	const scale = Math.max(box.widthMm / imageWidth, box.heightMm / imageHeight);
	const widthMm = imageWidth * scale;
	const heightMm = imageHeight * scale;
	return {
		xMm: box.xMm + (box.widthMm - widthMm) / 2,
		yMm: box.yMm + (box.heightMm - heightMm) / 2,
		widthMm,
		heightMm,
	};
};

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
	slots: readonly CardSlotRect[]
): number => {
	if (settings.layoutMode === 'stacked') return 1;
	if (settings.layoutMode === 'advanced') return inferSlotColumns(slots);
	return Math.max(1, resolvedGridCounts(settings).cols);
};

const identityDraw = (slot: CardSlotRect): TransformedBackRect => ({
	xMm: slot.xMm,
	yMm: slot.yMm,
	widthMm: slot.widthMm,
	heightMm: slot.heightMm,
	rotationDeg: 0,
});

const gutterfoldBackDraw = (
	slot: CardSlotRect,
	settings: CardsLayoutSettings
): TransformedBackRect => {
	const aligned = applyBackTransform(slot, settings);
	return {
		...aligned,
		rotationDeg: aligned.rotationDeg + 180,
	};
};

const placeFront = (
	slot: CardSlotRect,
	asset: CardImageAsset | null,
	bleedMm: number
): CardsSheetPlacement => ({
	trim: slot,
	draw: identityDraw(slot),
	bleedMm,
	asset,
	mirrorX: false,
});

const placeDuplexBack = (
	slot: CardSlotRect,
	asset: CardImageAsset | null,
	settings: CardsLayoutSettings,
	bleedMm: number
): CardsSheetPlacement => ({
	trim: slot,
	draw: applyBackTransform(slot, settings),
	bleedMm,
	asset,
	mirrorX: true,
});

const placeGutterfoldBack = (
	slot: CardSlotRect,
	asset: CardImageAsset | null,
	settings: CardsLayoutSettings,
	bleedMm: number
): CardsSheetPlacement => ({
	trim: slot,
	draw: gutterfoldBackDraw(slot, settings),
	bleedMm,
	asset,
	mirrorX: false,
});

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
	advancedSlots?: readonly CardSlotRect[]
): CardsSheetComposition => {
	const paired = pairCardFaces(
		deck,
		settings.duplexMode,
		settings.sharedBack
	);
	const layouts = computeCardsSheetLayouts(
		settings,
		paired.frontCount,
		advancedSlots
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
					placeFront(slot, faces[index]?.front ?? null, bleedMm)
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
					placements,
					page.slots
				)
			);
			return;
		}

		const frontPlacements = page.slots.map((slot, index) =>
			placeFront(slot, faces[index]?.front ?? null, bleedMm)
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

		const cols = columnsForMirror(settings, page.slots);
		const mirrored = mirrorBackSlotsForLongEdge(page.slots, cols);
		const backPlacements = mirrored.map((slot, index) =>
			placeDuplexBack(slot, faces[index]?.back ?? null, settings, bleedMm)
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
