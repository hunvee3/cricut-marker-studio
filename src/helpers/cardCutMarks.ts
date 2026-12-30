import {
	A4_PORTRAIT_HEIGHT_MM,
	A4_PORTRAIT_WIDTH_MM,
	DEFAULT_CARDS_LAYOUT,
} from '../cards/defaults';
import type { CardSlotRect, CutMarkStyle } from '../cards/types';

/** Outward tick / cross arm length (mm). */
export const CUT_MARK_TICK_MM = 4;
export const CUT_MARK_CROSS_ARM_MM = 4;
/** Gap between trim corner and the start of a tick or cross arm (mm). */
export const CUT_MARK_GAP_MM = 0.4;
/** Stroke thickness for preview and PDF (mm). */
export const CUT_MARK_STROKE_MM = 0.25;
export const PERFORATION_DASH_MM = 2;
export const PERFORATION_GAP_MM = 1.5;

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** Accept `#rgb` or `#rrggbb`. Anything else keeps the default grey. */
export const normalizeCutMarkColor = (value: unknown): string => {
	const fallback = DEFAULT_CARDS_LAYOUT.cutMarkColor;
	if (typeof value !== 'string') return fallback;
	const trimmed = value.trim();
	if (!HEX_COLOR.test(trimmed)) return fallback;
	if (trimmed.length === 4) {
		const r = trimmed[1];
		const g = trimmed[2];
		const b = trimmed[3];
		return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
	}
	return trimmed.toLowerCase();
};

const UNIQUE_EPS_MM = 0.001;
const MIN_SEGMENT_MM = 1e-6;

export const CUT_MARK_STYLES: readonly CutMarkStyle[] = [
	'none',
	'normal',
	'cross',
	'perforation',
	'to-edge',
];

export const isCutMarkStyle = (value: string): value is CutMarkStyle =>
	(CUT_MARK_STYLES as readonly string[]).includes(value);

export type CardCutMarkKind = 'line' | 'dash';

export type CardCutMarkPrimitive = {
	kind: CardCutMarkKind;
	x1Mm: number;
	y1Mm: number;
	x2Mm: number;
	y2Mm: number;
};

export type CardCutMarksInput = {
	pageWidthMm: number;
	pageHeightMm: number;
	slots: readonly CardSlotRect[];
	style: CutMarkStyle;
};

type Interval = { start: number; end: number };

type ValidSlot = {
	left: number;
	top: number;
	right: number;
	bottom: number;
};

const isPositiveFinite = (value: number): boolean =>
	Number.isFinite(value) && value > 0;

const nearlyEqual = (a: number, b: number): boolean =>
	Math.abs(a - b) <= UNIQUE_EPS_MM;

const clipRange = (
	a: number,
	b: number,
	min: number,
	max: number
): Interval | null => {
	const start = Math.max(min, Math.min(a, b));
	const end = Math.min(max, Math.max(a, b));
	if (end - start < MIN_SEGMENT_MM) return null;
	return { start, end };
};

const line = (
	kind: CardCutMarkKind,
	x1Mm: number,
	y1Mm: number,
	x2Mm: number,
	y2Mm: number
): CardCutMarkPrimitive => ({ kind, x1Mm, y1Mm, x2Mm, y2Mm });

const clipHorizontal = (
	kind: CardCutMarkKind,
	yMm: number,
	x1Mm: number,
	x2Mm: number,
	pageWidthMm: number,
	pageHeightMm: number
): CardCutMarkPrimitive | null => {
	if (yMm < -UNIQUE_EPS_MM || yMm > pageHeightMm + UNIQUE_EPS_MM) return null;
	const y = Math.min(pageHeightMm, Math.max(0, yMm));
	const range = clipRange(x1Mm, x2Mm, 0, pageWidthMm);
	if (!range) return null;
	return line(kind, range.start, y, range.end, y);
};

const clipVertical = (
	kind: CardCutMarkKind,
	xMm: number,
	y1Mm: number,
	y2Mm: number,
	pageWidthMm: number,
	pageHeightMm: number
): CardCutMarkPrimitive | null => {
	if (xMm < -UNIQUE_EPS_MM || xMm > pageWidthMm + UNIQUE_EPS_MM) return null;
	const x = Math.min(pageWidthMm, Math.max(0, xMm));
	const range = clipRange(y1Mm, y2Mm, 0, pageHeightMm);
	if (!range) return null;
	return line(kind, x, range.start, x, range.end);
};

const pushMark = (
	marks: CardCutMarkPrimitive[],
	mark: CardCutMarkPrimitive | null
) => {
	if (mark) marks.push(mark);
};

const validSlots = (slots: readonly CardSlotRect[]): ValidSlot[] => {
	const result: ValidSlot[] = [];
	for (const slot of slots) {
		if (
			!Number.isFinite(slot.xMm) ||
			!Number.isFinite(slot.yMm) ||
			!isPositiveFinite(slot.widthMm) ||
			!isPositiveFinite(slot.heightMm)
		) {
			continue;
		}
		result.push({
			left: slot.xMm,
			top: slot.yMm,
			right: slot.xMm + slot.widthMm,
			bottom: slot.yMm + slot.heightMm,
		});
	}
	return result;
};

const uniqueSorted = (values: number[]): number[] => {
	const sorted = [...values].sort((a, b) => a - b);
	const unique: number[] = [];
	for (const value of sorted) {
		const last = unique[unique.length - 1];
		if (last === undefined || !nearlyEqual(last, value)) unique.push(value);
	}
	return unique;
};

const subtractOpenIntervals = (
	span: Interval,
	holes: Interval[]
): Interval[] => {
	const cuts = holes
		.map((hole) => ({
			start: Math.max(span.start, hole.start),
			end: Math.min(span.end, hole.end),
		}))
		.filter((hole) => hole.end - hole.start > UNIQUE_EPS_MM)
		.sort((a, b) => a.start - b.start);

	const merged: Interval[] = [];
	for (const cut of cuts) {
		const last = merged[merged.length - 1];
		if (!last || cut.start > last.end + UNIQUE_EPS_MM) {
			merged.push({ ...cut });
		} else {
			last.end = Math.max(last.end, cut.end);
		}
	}

	const kept: Interval[] = [];
	let cursor = span.start;
	for (const hole of merged) {
		if (hole.start - cursor >= MIN_SEGMENT_MM) {
			kept.push({ start: cursor, end: hole.start });
		}
		cursor = Math.max(cursor, hole.end);
	}
	if (span.end - cursor >= MIN_SEGMENT_MM) {
		kept.push({ start: cursor, end: span.end });
	}
	return kept;
};

const dashAlong = (
	from: number,
	to: number,
	dashMm: number,
	gapMm: number
): Interval[] => {
	const start = Math.min(from, to);
	const end = Math.max(from, to);
	const length = end - start;
	if (length < MIN_SEGMENT_MM) return [];

	const dash = Math.max(dashMm, MIN_SEGMENT_MM);
	const gap = Math.max(gapMm, 0);
	const stride = dash + gap;
	const dashes: Interval[] = [];
	let cursor = start;
	while (cursor < end - MIN_SEGMENT_MM) {
		const dashEnd = Math.min(cursor + dash, end);
		if (dashEnd - cursor >= MIN_SEGMENT_MM) {
			dashes.push({ start: cursor, end: dashEnd });
		}
		cursor += stride;
	}
	return dashes;
};

const outwardTick = (
	marks: CardCutMarkPrimitive[],
	axis: 'h' | 'v',
	fixed: number,
	from: number,
	direction: -1 | 1,
	pageWidthMm: number,
	pageHeightMm: number
) => {
	const start = from + direction * CUT_MARK_GAP_MM;
	const end = from + direction * (CUT_MARK_GAP_MM + CUT_MARK_TICK_MM);
	if (axis === 'h') {
		pushMark(
			marks,
			clipHorizontal('line', fixed, start, end, pageWidthMm, pageHeightMm)
		);
		return;
	}
	pushMark(
		marks,
		clipVertical('line', fixed, start, end, pageWidthMm, pageHeightMm)
	);
};

const addNormalMarks = (
	marks: CardCutMarkPrimitive[],
	slots: ValidSlot[],
	pageWidthMm: number,
	pageHeightMm: number
) => {
	for (const slot of slots) {
		// Top-left: left and up
		outwardTick(marks, 'h', slot.top, slot.left, -1, pageWidthMm, pageHeightMm);
		outwardTick(marks, 'v', slot.left, slot.top, -1, pageWidthMm, pageHeightMm);
		// Top-right: right and up
		outwardTick(marks, 'h', slot.top, slot.right, 1, pageWidthMm, pageHeightMm);
		outwardTick(marks, 'v', slot.right, slot.top, -1, pageWidthMm, pageHeightMm);
		// Bottom-left: left and down
		outwardTick(
			marks,
			'h',
			slot.bottom,
			slot.left,
			-1,
			pageWidthMm,
			pageHeightMm
		);
		outwardTick(
			marks,
			'v',
			slot.left,
			slot.bottom,
			1,
			pageWidthMm,
			pageHeightMm
		);
		// Bottom-right: right and down
		outwardTick(
			marks,
			'h',
			slot.bottom,
			slot.right,
			1,
			pageWidthMm,
			pageHeightMm
		);
		outwardTick(
			marks,
			'v',
			slot.right,
			slot.bottom,
			1,
			pageWidthMm,
			pageHeightMm
		);
	}
};

const addCrossAt = (
	marks: CardCutMarkPrimitive[],
	xMm: number,
	yMm: number,
	pageWidthMm: number,
	pageHeightMm: number
) => {
	const inner = CUT_MARK_GAP_MM;
	const outer = CUT_MARK_GAP_MM + CUT_MARK_CROSS_ARM_MM;
	pushMark(
		marks,
		clipHorizontal(
			'line',
			yMm,
			xMm - outer,
			xMm - inner,
			pageWidthMm,
			pageHeightMm
		)
	);
	pushMark(
		marks,
		clipHorizontal(
			'line',
			yMm,
			xMm + inner,
			xMm + outer,
			pageWidthMm,
			pageHeightMm
		)
	);
	pushMark(
		marks,
		clipVertical(
			'line',
			xMm,
			yMm - outer,
			yMm - inner,
			pageWidthMm,
			pageHeightMm
		)
	);
	pushMark(
		marks,
		clipVertical(
			'line',
			xMm,
			yMm + inner,
			yMm + outer,
			pageWidthMm,
			pageHeightMm
		)
	);
};

const addCrossMarks = (
	marks: CardCutMarkPrimitive[],
	slots: ValidSlot[],
	pageWidthMm: number,
	pageHeightMm: number
) => {
	for (const slot of slots) {
		addCrossAt(marks, slot.left, slot.top, pageWidthMm, pageHeightMm);
		addCrossAt(marks, slot.right, slot.top, pageWidthMm, pageHeightMm);
		addCrossAt(marks, slot.left, slot.bottom, pageWidthMm, pageHeightMm);
		addCrossAt(marks, slot.right, slot.bottom, pageWidthMm, pageHeightMm);
	}
};

const edgeKey = (a: number, b: number, c: number): string =>
	`${a.toFixed(3)}:${Math.min(b, c).toFixed(3)}:${Math.max(b, c).toFixed(3)}`;

const addPerforationMarks = (
	marks: CardCutMarkPrimitive[],
	slots: ValidSlot[],
	pageWidthMm: number,
	pageHeightMm: number
) => {
	const seen = new Set<string>();

	const addHorizontalEdge = (yMm: number, x1Mm: number, x2Mm: number) => {
		const key = `h:${edgeKey(yMm, x1Mm, x2Mm)}`;
		if (seen.has(key)) return;
		seen.add(key);
		const clipped = clipHorizontal(
			'dash',
			yMm,
			x1Mm,
			x2Mm,
			pageWidthMm,
			pageHeightMm
		);
		if (!clipped) return;
		for (const dash of dashAlong(
			clipped.x1Mm,
			clipped.x2Mm,
			PERFORATION_DASH_MM,
			PERFORATION_GAP_MM
		)) {
			marks.push(line('dash', dash.start, clipped.y1Mm, dash.end, clipped.y1Mm));
		}
	};

	const addVerticalEdge = (xMm: number, y1Mm: number, y2Mm: number) => {
		const key = `v:${edgeKey(xMm, y1Mm, y2Mm)}`;
		if (seen.has(key)) return;
		seen.add(key);
		const clipped = clipVertical(
			'dash',
			xMm,
			y1Mm,
			y2Mm,
			pageWidthMm,
			pageHeightMm
		);
		if (!clipped) return;
		for (const dash of dashAlong(
			clipped.y1Mm,
			clipped.y2Mm,
			PERFORATION_DASH_MM,
			PERFORATION_GAP_MM
		)) {
			marks.push(line('dash', clipped.x1Mm, dash.start, clipped.x1Mm, dash.end));
		}
	};

	for (const slot of slots) {
		addHorizontalEdge(slot.top, slot.left, slot.right);
		addHorizontalEdge(slot.bottom, slot.left, slot.right);
		addVerticalEdge(slot.left, slot.top, slot.bottom);
		addVerticalEdge(slot.right, slot.top, slot.bottom);
	}
};

const verticalHolesAtX = (slots: ValidSlot[], xMm: number): Interval[] =>
	slots
		.filter(
			(slot) =>
				xMm > slot.left + UNIQUE_EPS_MM && xMm < slot.right - UNIQUE_EPS_MM
		)
		.map((slot) => ({ start: slot.top, end: slot.bottom }));

const horizontalHolesAtY = (slots: ValidSlot[], yMm: number): Interval[] =>
	slots
		.filter(
			(slot) =>
				yMm > slot.top + UNIQUE_EPS_MM && yMm < slot.bottom - UNIQUE_EPS_MM
		)
		.map((slot) => ({ start: slot.left, end: slot.right }));

const addToEdgeMarks = (
	marks: CardCutMarkPrimitive[],
	slots: ValidSlot[],
	pageWidthMm: number,
	pageHeightMm: number
) => {
	const xs = uniqueSorted(slots.flatMap((slot) => [slot.left, slot.right]));
	const ys = uniqueSorted(slots.flatMap((slot) => [slot.top, slot.bottom]));

	for (const xMm of xs) {
		const kept = subtractOpenIntervals(
			{ start: 0, end: pageHeightMm },
			verticalHolesAtX(slots, xMm)
		);
		for (const segment of kept) {
			pushMark(
				marks,
				clipVertical(
					'line',
					xMm,
					segment.start,
					segment.end,
					pageWidthMm,
					pageHeightMm
				)
			);
		}
	}

	for (const yMm of ys) {
		const kept = subtractOpenIntervals(
			{ start: 0, end: pageWidthMm },
			horizontalHolesAtY(slots, yMm)
		);
		for (const segment of kept) {
			pushMark(
				marks,
				clipHorizontal(
					'line',
					yMm,
					segment.start,
					segment.end,
					pageWidthMm,
					pageHeightMm
				)
			);
		}
	}
};

/**
 * Drawable cut-mark primitives in mm (top-left origin) for the given trim slots.
 * Preview and Generate import this helper; it does not draw.
 */
export const computeCardCutMarks = (
	input: CardCutMarksInput
): CardCutMarkPrimitive[] => {
	const pageWidthMm = input.pageWidthMm;
	const pageHeightMm = input.pageHeightMm;
	if (!isPositiveFinite(pageWidthMm) || !isPositiveFinite(pageHeightMm)) {
		return [];
	}

	const style = isCutMarkStyle(input.style) ? input.style : 'none';
	if (style === 'none') return [];

	const slots = validSlots(input.slots);
	if (slots.length === 0) return [];

	const marks: CardCutMarkPrimitive[] = [];
	if (style === 'normal') {
		addNormalMarks(marks, slots, pageWidthMm, pageHeightMm);
	} else if (style === 'cross') {
		addCrossMarks(marks, slots, pageWidthMm, pageHeightMm);
	} else if (style === 'perforation') {
		addPerforationMarks(marks, slots, pageWidthMm, pageHeightMm);
	} else if (style === 'to-edge') {
		addToEdgeMarks(marks, slots, pageWidthMm, pageHeightMm);
	}
	return marks;
};

/** Convenience defaults when the caller is on A4 portrait. */
export const computeA4CardCutMarks = (
	slots: readonly CardSlotRect[],
	style: CutMarkStyle
): CardCutMarkPrimitive[] =>
	computeCardCutMarks({
		pageWidthMm: A4_PORTRAIT_WIDTH_MM,
		pageHeightMm: A4_PORTRAIT_HEIGHT_MM,
		slots,
		style,
	});

export default computeCardCutMarks;
