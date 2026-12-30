import { arrayBufferBytes } from './arrayBufferBytes';

export type ZipEntry = {
	name: string;
	data: Uint8Array;
};

const CRC_TABLE = (() => {
	const table = new Uint32Array(256);
	for (let i = 0; i < 256; i++) {
		let c = i;
		for (let k = 0; k < 8; k++) {
			c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		}
		table[i] = c >>> 0;
	}
	return table;
})();

const crc32 = (data: Uint8Array): number => {
	let c = 0xffffffff;
	for (let i = 0; i < data.length; i++) {
		c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
	}
	return (c ^ 0xffffffff) >>> 0;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const u16 = (view: DataView, offset: number, value: number) =>
	view.setUint16(offset, value, true);
const u32 = (view: DataView, offset: number, value: number) =>
	view.setUint32(offset, value, true);

const readU16 = (view: DataView, offset: number) => view.getUint16(offset, true);
const readU32 = (view: DataView, offset: number) => view.getUint32(offset, true);

const LOCAL_SIG = 0x04034b50;
const CENTRAL_SIG = 0x02014b50;
const EOCD_SIG = 0x06054b50;

/** Pack named entries into a ZIP archive using store (no compression). */
export const zipStore = (entries: ZipEntry[]): Uint8Array => {
	const locals: Uint8Array[] = [];
	const centrals: Uint8Array[] = [];
	let offset = 0;

	for (const entry of entries) {
		const nameBytes = encoder.encode(entry.name);
		const crc = crc32(entry.data);
		const local = new Uint8Array(30 + nameBytes.length + entry.data.length);
		const localView = new DataView(local.buffer);
		u32(localView, 0, LOCAL_SIG);
		u16(localView, 4, 20);
		u16(localView, 6, 0);
		u16(localView, 8, 0);
		u16(localView, 10, 0);
		u16(localView, 12, 0);
		u32(localView, 14, crc);
		u32(localView, 18, entry.data.length);
		u32(localView, 22, entry.data.length);
		u16(localView, 26, nameBytes.length);
		u16(localView, 28, 0);
		local.set(nameBytes, 30);
		local.set(entry.data, 30 + nameBytes.length);
		locals.push(local);

		const central = new Uint8Array(46 + nameBytes.length);
		const centralView = new DataView(central.buffer);
		u32(centralView, 0, CENTRAL_SIG);
		u16(centralView, 4, 20);
		u16(centralView, 6, 20);
		u16(centralView, 8, 0);
		u16(centralView, 10, 0);
		u16(centralView, 12, 0);
		u16(centralView, 14, 0);
		u32(centralView, 16, crc);
		u32(centralView, 20, entry.data.length);
		u32(centralView, 24, entry.data.length);
		u16(centralView, 28, nameBytes.length);
		u16(centralView, 30, 0);
		u16(centralView, 32, 0);
		u16(centralView, 34, 0);
		u16(centralView, 36, 0);
		u32(centralView, 38, 0);
		u32(centralView, 42, offset);
		central.set(nameBytes, 46);
		centrals.push(central);

		offset += local.length;
	}

	const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
	const eocd = new Uint8Array(22);
	const eocdView = new DataView(eocd.buffer);
	u32(eocdView, 0, EOCD_SIG);
	u16(eocdView, 4, 0);
	u16(eocdView, 6, 0);
	u16(eocdView, 8, entries.length);
	u16(eocdView, 10, entries.length);
	u32(eocdView, 12, centralSize);
	u32(eocdView, 16, offset);
	u16(eocdView, 20, 0);

	const total =
		locals.reduce((sum, part) => sum + part.length, 0) + centralSize + eocd.length;
	const out = new Uint8Array(total);
	let cursor = 0;
	for (const part of locals) {
		out.set(part, cursor);
		cursor += part.length;
	}
	for (const part of centrals) {
		out.set(part, cursor);
		cursor += part.length;
	}
	out.set(eocd, cursor);
	return out;
};

const inflateRaw = async (data: Uint8Array): Promise<Uint8Array> => {
	if (typeof DecompressionStream === 'undefined') {
		throw new Error('This browser cannot read compressed project files.');
	}
	const stream = new Blob([arrayBufferBytes(data)]).stream().pipeThrough(
		new DecompressionStream('deflate-raw')
	);
	const buffer = await new Response(stream).arrayBuffer();
	return new Uint8Array(buffer);
};

const findEocd = (bytes: Uint8Array): number => {
	const min = Math.max(0, bytes.length - 22 - 65535);
	for (let i = bytes.length - 22; i >= min; i--) {
		if (
			bytes[i] === 0x50 &&
			bytes[i + 1] === 0x4b &&
			bytes[i + 2] === 0x05 &&
			bytes[i + 3] === 0x06
		) {
			return i;
		}
	}
	throw new Error('Not a valid project file (ZIP end record missing).');
};

/** Unpack a ZIP archive. Supports store and deflate entries. */
export const unzip = async (bytes: Uint8Array): Promise<Map<string, Uint8Array>> => {
	if (bytes.length < 22) {
		throw new Error('Not a valid project file (too small).');
	}
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const eocd = findEocd(bytes);
	const count = readU16(view, eocd + 10);
	const centralOffset = readU32(view, eocd + 16);
	const files = new Map<string, Uint8Array>();

	let cursor = centralOffset;
	for (let i = 0; i < count; i++) {
		if (readU32(view, cursor) !== CENTRAL_SIG) {
			throw new Error('Not a valid project file (corrupt ZIP directory).');
		}
		const method = readU16(view, cursor + 10);
		const compressedSize = readU32(view, cursor + 20);
		const nameLen = readU16(view, cursor + 28);
		const extraLen = readU16(view, cursor + 30);
		const commentLen = readU16(view, cursor + 32);
		const localOffset = readU32(view, cursor + 42);
		const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen));

		if (readU32(view, localOffset) !== LOCAL_SIG) {
			throw new Error('Not a valid project file (corrupt ZIP entry).');
		}
		const localNameLen = readU16(view, localOffset + 26);
		const localExtraLen = readU16(view, localOffset + 28);
		const dataStart = localOffset + 30 + localNameLen + localExtraLen;
		const compressed = bytes.subarray(dataStart, dataStart + compressedSize);

		let data: Uint8Array;
		if (method === 0) {
			data = compressed.slice();
		} else if (method === 8) {
			data = await inflateRaw(compressed);
		} else {
			throw new Error(`Unsupported ZIP compression method ${method}.`);
		}
		files.set(name, data);
		cursor += 46 + nameLen + extraLen + commentLen;
	}

	return files;
};
