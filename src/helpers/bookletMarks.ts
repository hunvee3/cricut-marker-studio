import { mmToPdfPoints } from './mmToPdfPoints';

/** Cutting-cross arm length on the sheet (1 cm). */
export const CUTTING_CROSS_ARM_MM = 10;
/** Stroke thickness (0.5 mm). */
export const CUTTING_CROSS_STROKE_MM = 0.5;
export const CUTTING_CROSS_ARM_PT = mmToPdfPoints(CUTTING_CROSS_ARM_MM);
export const CUTTING_CROSS_GAP_PT = mmToPdfPoints(0.4);
export const CUTTING_CROSS_STROKE_PT = mmToPdfPoints(CUTTING_CROSS_STROKE_MM);

/** Grey trim marks (PDF 0–1 RGB). */
export const CUTTING_CROSS_RGB = {
	r: 0.55,
	g: 0.55,
	b: 0.55,
} as const;

/** CSS / preview equivalent. */
export const CUTTING_CROSS_CSS = 'rgb(140, 140, 140)';

/**
 * Source-page strip thickness (PDF points) sampled and stretched into the
 * bleed band — approximates extending the border pixels outward.
 */
export const BLEED_EDGE_STRIP_PT = 0.75;
