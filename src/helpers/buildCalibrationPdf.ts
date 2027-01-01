import { DEFAULT_TARGET_DPI, type TargetDpi } from './targetDpi';
import { rasterizePdfBytesAtDpi } from './rasterizePdfAtDpi';
import {
	PDFDocument,
	StandardFonts,
	degrees,
	rgb,
	type PDFFont,
	type PDFPage,
} from 'pdf-lib';
import {
	buildRegistrationMarks,
	MARK_CROSS_HALF_MM,
	MARK_DOT_RADIUS_MM,
	MARK_RADIUS_MM,
	MARK_STROKE_MM,
} from './registrationMarks';
import { MM_TO_PT, mmToPdfPoints } from './mmToPdfPoints';
import type { FlipStyle } from './calibrationTypes';

const BLACK = rgb(0, 0, 0);
const TICK_STROKE_MM = 0.15;
const RULER_Y_MM = 30;
const RULER_X_MM = 30;

/** Drawing helper: coordinates in mm from the page top-left; optional 180 degree turn. */
const makeCanvas = (
	page: PDFPage,
	font: PDFFont,
	pageWidthPt: number,
	pageHeightPt: number,
	rotate180: boolean
) => {
	const pt = (xMm: number, yMm: number) => {
		const x = mmToPdfPoints(xMm);
		const y = pageHeightPt - mmToPdfPoints(yMm);
		return rotate180 ? { x: pageWidthPt - x, y: pageHeightPt - y } : { x, y };
	};

	return {
		line: (x0: number, y0: number, x1: number, y1: number, strokeMm: number) => {
			page.drawLine({
				start: pt(x0, y0),
				end: pt(x1, y1),
				thickness: mmToPdfPoints(strokeMm),
				color: BLACK,
			});
		},
		circle: (cx: number, cy: number, rMm: number, strokeMm: number | null) => {
			const c = pt(cx, cy);
			if (strokeMm === null) {
				page.drawCircle({ x: c.x, y: c.y, size: mmToPdfPoints(rMm), color: BLACK });
			} else {
				page.drawCircle({
					x: c.x,
					y: c.y,
					size: mmToPdfPoints(rMm),
					borderColor: BLACK,
					borderWidth: mmToPdfPoints(strokeMm),
				});
			}
		},
		text: (value: string, xMm: number, yMm: number, sizePt: number) => {
			const p = pt(xMm, yMm);
			page.drawText(value, {
				x: p.x,
				y: p.y,
				size: sizePt,
				font,
				color: BLACK,
				rotate: rotate180 ? degrees(180) : undefined,
			});
		},
	};
};

type Canvas = ReturnType<typeof makeCanvas>;

/** Circle + crosshair + center dot; with `ticks`, 1 mm graduations along both arms. */
const drawMark = (g: Canvas, cx: number, cy: number, ticks: boolean) => {
	const arm = MARK_CROSS_HALF_MM;
	g.circle(cx, cy, MARK_RADIUS_MM, MARK_STROKE_MM);
	g.line(cx - arm, cy, cx + arm, cy, MARK_STROKE_MM);
	g.line(cx, cy - arm, cx, cy + arm, MARK_STROKE_MM);
	g.circle(cx, cy, MARK_DOT_RADIUS_MM, null);

	if (!ticks) return;
	for (let i = -arm; i <= arm; i++) {
		if (i === 0) continue;
		const half = i % 5 === 0 ? 1.6 : 0.8;
		g.line(cx + i, cy - half, cx + i, cy + half, TICK_STROKE_MM);
		g.line(cx - half, cy + i, cx + half, cy + i, TICK_STROKE_MM);
	}
};

/** mm ruler along the top (horizontal) and left (vertical), labelled in mm from the page edge. */
const drawRulers = (g: Canvas, pageWidthMm: number, pageHeightMm: number) => {
	const x0 = 10;
	const x1 = Math.floor(pageWidthMm - 10);
	g.line(x0, RULER_Y_MM, x1, RULER_Y_MM, TICK_STROKE_MM);
	for (let x = x0; x <= x1; x++) {
		const len = x % 10 === 0 ? 3 : x % 5 === 0 ? 2 : 1;
		g.line(x, RULER_Y_MM, x, RULER_Y_MM + len, TICK_STROKE_MM);
		if (x % 10 === 0) g.text(String(x), x - 1.2, RULER_Y_MM + 6, 5);
	}

	const y0 = 40;
	const y1 = Math.floor(pageHeightMm - 20);
	g.line(RULER_X_MM, y0, RULER_X_MM, y1, TICK_STROKE_MM);
	for (let y = y0; y <= y1; y++) {
		const len = y % 10 === 0 ? 3 : y % 5 === 0 ? 2 : 1;
		g.line(RULER_X_MM, y, RULER_X_MM + len, y, TICK_STROKE_MM);
		if (y % 10 === 0) g.text(String(y), RULER_X_MM + 4.5, y + 0.8, 5);
	}
};

const ANGLE_ORIGIN_MM = 4;
const ANGLE_R0_MM = 100;
const ANGLE_R1_MM = 190;
const ANGLE_MAX_DEG = 0.8;

/**
 * Angle ruler fanning out from the top-left corner along the top and left edges.
 * Front: rays every 0.1 deg (-0.8..+0.8) with 0 deg as the true edge direction.
 * Back (`rays` false): only the 0 deg baselines, so the back baseline can be read
 * against the front rays. At 190 mm, 0.1 deg is about 0.33 mm.
 */
const drawAngleRuler = (g: Canvas, rays: boolean) => {
	const o = ANGLE_ORIGIN_MM;
	const toRad = Math.PI / 180;
	const steps = Math.round(ANGLE_MAX_DEG * 10);
	for (let i = -steps; i <= steps; i++) {
		if (!rays && i !== 0) continue;
		const a = (i / 10) * toRad;
		const major = i % 5 === 0;
		const r0 = i === 0 ? ANGLE_R0_MM - 15 : major ? ANGLE_R0_MM - 6 : ANGLE_R0_MM;
		const c = Math.cos(a);
		const s = Math.sin(a);
		const stroke = i === 0 ? 0.25 : TICK_STROKE_MM;
		// Horizontal fan (from the top edge)
		g.line(o + r0 * c, o + r0 * s, o + ANGLE_R1_MM * c, o + ANGLE_R1_MM * s, stroke);
		// Vertical fan (from the left edge)
		g.line(o + r0 * s, o + r0 * c, o + ANGLE_R1_MM * s, o + ANGLE_R1_MM * c, stroke);
		if (rays && (major || i === 0)) {
			const label = `${i > 0 ? '+' : ''}${(i / 10).toFixed(1)}`;
			g.text(label, o + (ANGLE_R1_MM + 2) * c, o + (ANGLE_R1_MM + 2) * s + 0.8, 5);
			g.text(label, o + ANGLE_R1_MM * s + 1.5, o + (ANGLE_R1_MM + 3) * c, 5);
		}
	}
	if (rays) g.text('deg', o + ANGLE_R1_MM + 2, o + 6, 5);
};

const drawSide = (
	page: PDFPage,
	font: PDFFont,
	pageWidthPt: number,
	pageHeightPt: number,
	side: 'front' | 'back',
	rotate180: boolean,
	flipStyle: FlipStyle
) => {
	const pageWidthMm = pageWidthPt / MM_TO_PT;
	const pageHeightMm = pageHeightPt / MM_TO_PT;
	const g = makeCanvas(page, font, pageWidthPt, pageHeightPt, rotate180);
	const marks = buildRegistrationMarks(pageWidthMm, pageHeightMm);

	page.drawRectangle({
		x: 0,
		y: 0,
		width: pageWidthPt,
		height: pageHeightPt,
		color: rgb(1, 1, 1),
	});

	const front = side === 'front';
	for (const [i, mark] of marks.entries()) {
		drawMark(g, mark.xMm, mark.yMm, front);
		if (front) g.text(String(i + 1), mark.xMm + 6, mark.yMm + 9.5, 8);
	}

	if (front) drawRulers(g, pageWidthMm, pageHeightMm);
	drawAngleRuler(g, front);

	g.text(
		front ? 'FRONT  -  print at 100%' : `BACK  -  ${flipStyle} flip`,
		32,
		9,
		7
	);
};

/**
 * Two-page calibration sheet for measuring duplex alignment by hand.
 * Page 0 = Front: numbered marks with mm graduations on both arms, plus mm
 * rulers. Page 1 = Back: plain marks at the same positions. Hold the printed
 * sheet to a light and read where each back dot sits against the front ticks.
 * Short-edge flip: back content is drawn rotated 180 degrees for tumble duplex.
 */
export const buildCalibrationPdf = async (
	pageWidthPt: number,
	pageHeightPt: number,
	flipStyle: FlipStyle,
	targetDpi: TargetDpi = DEFAULT_TARGET_DPI
): Promise<Uint8Array> => {
	const doc = await PDFDocument.create();
	const font = await doc.embedFont(StandardFonts.Helvetica);

	const front = doc.addPage([pageWidthPt, pageHeightPt]);
	drawSide(front, font, pageWidthPt, pageHeightPt, 'front', false, flipStyle);

	const back = doc.addPage([pageWidthPt, pageHeightPt]);
	drawSide(
		back,
		font,
		pageWidthPt,
		pageHeightPt,
		'back',
		flipStyle === 'short-edge',
		flipStyle
	);

	const bytes = await doc.save();
	if (targetDpi === DEFAULT_TARGET_DPI) {
		return bytes;
	}
	return rasterizePdfBytesAtDpi(bytes, targetDpi, { format: 'png' });
};
