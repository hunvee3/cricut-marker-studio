import type { PageTransform } from '../store/atoms/printerTransformAtom';
import { mmToPdfPoints } from './mmToPdfPoints';

/** PDF affine matrix [a, b, c, d, e, f]: x' = ax + cy + e, y' = bx + dy + f */
export type AffineMatrix = [number, number, number, number, number, number];

const IDENTITY: AffineMatrix = [1, 0, 0, 1, 0, 0];

/** Multiply M2 · M1 (apply M1 first, then M2). */
export const multiplyAffine = (m2: AffineMatrix, m1: AffineMatrix): AffineMatrix => {
	const [a2, b2, c2, d2, e2, f2] = m2;
	const [a1, b1, c1, d1, e1, f1] = m1;
	return [
		a2 * a1 + c2 * b1,
		b2 * a1 + d2 * b1,
		a2 * c1 + c2 * d1,
		b2 * c1 + d2 * d1,
		a2 * e1 + c2 * f1 + e2,
		b2 * e1 + d2 * f1 + f2,
	];
};

const asFinite = (n: number): number =>
	typeof n === 'number' && Number.isFinite(n) ? n : Number(n) || 0;

export const isIdentityPageTransform = (t: PageTransform): boolean =>
	asFinite(t.offsetXMm) === 0 &&
	asFinite(t.offsetYMm) === 0 &&
	asFinite(t.rotationDeg) === 0 &&
	asFinite(t.skewMm) === 0;

/**
 * Build CTM for printer compensation: offset → rotation (top-center, +CCW) → skew (top fixed).
 */
export const buildPageTransformMatrix = (
	t: PageTransform,
	pageWidth: number,
	pageHeight: number
): AffineMatrix => {
	if (isIdentityPageTransform(t) || pageWidth <= 0 || pageHeight <= 0) {
		return IDENTITY;
	}

	const offsetXMm = asFinite(t.offsetXMm);
	const offsetYMm = asFinite(t.offsetYMm);
	const rotationDeg = asFinite(t.rotationDeg);
	const skewMm = asFinite(t.skewMm);

	const offsetX = mmToPdfPoints(offsetXMm);
	const offsetY = mmToPdfPoints(-offsetYMm); // −mm → content up
	const skewPt = mmToPdfPoints(skewMm);
	const theta = (rotationDeg * Math.PI) / 180;
	const cos = Math.cos(theta);
	const sin = Math.sin(theta);

	const mOffset: AffineMatrix = [1, 0, 0, 1, offsetX, offsetY];

	const cx = pageWidth / 2;
	const cy = pageHeight;
	const tToOrigin: AffineMatrix = [1, 0, 0, 1, -cx, -cy];
	const mRotate: AffineMatrix = [cos, sin, -sin, cos, 0, 0];
	const tBack: AffineMatrix = [1, 0, 0, 1, cx, cy];
	const mRot = multiplyAffine(tBack, multiplyAffine(mRotate, tToOrigin));

	const s = skewPt / pageHeight;
	const mSkew: AffineMatrix = [1, 0, -s, 1, s * pageHeight, 0];

	// M = M_skew · M_rot · M_offset
	return multiplyAffine(mSkew, multiplyAffine(mRot, mOffset));
};
