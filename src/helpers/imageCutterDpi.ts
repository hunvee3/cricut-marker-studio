import { DEFAULT_CUTTER_DPI } from '../cards/imageCutterDefaults';

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const readU32 = (bytes: Uint8Array, offset: number): number =>
	((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>>
	0;

const readU16 = (bytes: Uint8Array, offset: number): number =>
	((bytes[offset] << 8) | bytes[offset + 1]) & 0xffff;

const ascii = (bytes: Uint8Array, offset: number, length: number): string =>
	String.fromCharCode(...bytes.subarray(offset, offset + length));

const usableDpi = (value: number): number | null =>
	Number.isFinite(value) && value > 0 ? value : null;

const readPngDpi = (bytes: Uint8Array): number | null => {
	if (bytes.length < 24 || PNG_SIG.some((value, index) => bytes[index] !== value)) {
		return null;
	}
	let offset = 8;
	while (offset + 12 <= bytes.length) {
		const length = readU32(bytes, offset);
		const type = ascii(bytes, offset + 4, 4);
		const dataStart = offset + 8;
		if (dataStart + length > bytes.length) break;
		if (type === 'pHYs' && length === 9) {
			const ppuX = readU32(bytes, dataStart);
			const ppuY = readU32(bytes, dataStart + 4);
			const unit = bytes[dataStart + 8];
			if (unit === 1) {
				const dpiX = usableDpi(ppuX * 0.0254);
				const dpiY = usableDpi(ppuY * 0.0254);
				if (dpiX && dpiY) return (dpiX + dpiY) / 2;
				return dpiX ?? dpiY;
			}
		}
		if (type === 'IEND') break;
		offset = dataStart + length + 4;
	}
	return null;
};

const readJpegExifDpi = (bytes: Uint8Array, start: number, length: number): number | null => {
	const end = Math.min(bytes.length, start + length);
	if (start + 14 > end || ascii(bytes, start, 4) !== 'Exif') return null;
	const tiff = start + 6;
	if (tiff + 8 > end) return null;
	const little = bytes[tiff] === 0x49 && bytes[tiff + 1] === 0x49;
	const read16 = (offset: number) =>
		little
			? bytes[offset] | (bytes[offset + 1] << 8)
			: (bytes[offset] << 8) | bytes[offset + 1];
	const read32 = (offset: number) =>
		little
			? (bytes[offset] |
					(bytes[offset + 1] << 8) |
					(bytes[offset + 2] << 16) |
					(bytes[offset + 3] << 24)) >>>
				0
			: readU32(bytes, offset);
	if (read16(tiff + 2) !== 42) return null;
	const ifd = tiff + read32(tiff + 4);
	if (ifd + 2 > end) return null;
	const count = read16(ifd);
	let xRes: number | null = null;
	let unit = 2;
	for (let i = 0; i < count; i++) {
		const entry = ifd + 2 + i * 12;
		if (entry + 12 > end) break;
		const tag = read16(entry);
		const type = read16(entry + 2);
		const valueOffset = entry + 8;
		if (tag === 0x011a && type === 5) {
			const rationalAt = tiff + read32(valueOffset);
			if (rationalAt + 8 <= end) {
				const numerator = read32(rationalAt);
				const denominator = read32(rationalAt + 4) || 1;
				xRes = numerator / denominator;
			}
		}
		if (tag === 0x0128) {
			unit = read16(valueOffset);
		}
	}
	if (!xRes) return null;
	if (unit === 3) return usableDpi(xRes * 2.54);
	return usableDpi(xRes);
};

const readJpegDpi = (bytes: Uint8Array): number | null => {
	if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
	let offset = 2;
	let exifDpi: number | null = null;
	while (offset + 4 <= bytes.length) {
		if (bytes[offset] !== 0xff) break;
		const marker = bytes[offset + 1];
		if (marker === 0xda || marker === 0xd9) break;
		const length = readU16(bytes, offset + 2);
		if (length < 2 || offset + 2 + length > bytes.length) break;
		const dataStart = offset + 4;
		const dataLength = length - 2;
		if (marker === 0xe0 && dataLength >= 12 && ascii(bytes, dataStart, 4) === 'JFIF') {
			const units = bytes[dataStart + 7];
			const xDensity = readU16(bytes, dataStart + 8);
			const yDensity = readU16(bytes, dataStart + 10);
			if (units === 1) {
				return usableDpi((xDensity + yDensity) / 2) ?? usableDpi(xDensity);
			}
			if (units === 2) {
				const dpiX = usableDpi(xDensity * 2.54);
				const dpiY = usableDpi(yDensity * 2.54);
				if (dpiX && dpiY) return (dpiX + dpiY) / 2;
				return dpiX ?? dpiY;
			}
		}
		if (marker === 0xe1 && !exifDpi) {
			exifDpi = readJpegExifDpi(bytes, dataStart, dataLength);
		}
		offset += 2 + length;
	}
	return exifDpi;
};

export const readImageDpiInfo = async (file: File, fallbackDpi: number = DEFAULT_CUTTER_DPI): Promise<{ dpi: number; dpiFromMetadata: boolean }> => {
	const bytes = new Uint8Array(await file.arrayBuffer());
	const dpi = readPngDpi(bytes) ?? readJpegDpi(bytes);
	if (dpi !== null) return { dpi, dpiFromMetadata: true };
	return { dpi: fallbackDpi, dpiFromMetadata: false };
};

export const readImageDpi = async (file: File, fallbackDpi: number = DEFAULT_CUTTER_DPI): Promise<number> => {
	const { dpi } = await readImageDpiInfo(file, fallbackDpi);
	return dpi;
};

export const mmToPx = (mm: number, dpi: number): number => Math.round((mm * dpi) / 25.4);

export const pxToMm = (px: number, dpi: number): number => (px * 25.4) / dpi;
