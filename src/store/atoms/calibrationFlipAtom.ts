import { atom, useAtom } from 'jotai';
import type { FlipStyle } from '../../helpers/calibrationTypes';

export const DEFAULT_CALIBRATION_FLIP: FlipStyle = 'long-edge';

export const isCalibrationFlip = (value: unknown): value is FlipStyle =>
	value === 'long-edge' || value === 'short-edge' || value === 'refeed';

export const normalizeCalibrationFlip = (value: unknown): FlipStyle =>
	isCalibrationFlip(value) ? value : DEFAULT_CALIBRATION_FLIP;

const calibrationFlipAtom = atom<FlipStyle>(DEFAULT_CALIBRATION_FLIP);

export const useCalibrationFlipAtom = () => useAtom(calibrationFlipAtom);

export default calibrationFlipAtom;
