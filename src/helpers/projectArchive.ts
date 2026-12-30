import { arrayBufferBytes } from './arrayBufferBytes';

export type ArchiveEntry = {
	name: string;
	data: Uint8Array;
};

const MAGIC = [0x43, 0x4d, 0x53, 0x50]; // CMSP
const CONTAINER_VERSION = 1;
const COMPRESSION_GZIP = 1;
const HEADER_SIZE = 8;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const looksLikeMagic = (bytes: Uint8Array): boolean =>
	bytes.length >= HEADER_SIZE &&
	bytes[0] === MAGIC[0] &&
	bytes[1] === MAGIC[1] &&
	bytes[2] === MAGIC[2] &&
	bytes[3] === MAGIC[3];

export const looksLikeCmsprojArchive = looksLikeMagic;

const requireCompression = () => {
	if (typeof CompressionStream === 'undefined' || typeof DecompressionStream === 'undefined') {
		throw new Error('This browser cannot compress or open project files.');
	}
};

const gzip = async (data: Uint8Array): Promise<Uint8Array> => {
	requireCompression();
	const stream = new Blob([arrayBufferBytes(data)])
		.stream()
		.pipeThrough(new CompressionStream('gzip'));
	return new Uint8Array(await new Response(stream).arrayBuffer());
};

const gunzip = async (data: Uint8Array): Promise<Uint8Array> => {
	requireCompression();
	const stream = new Blob([arrayBufferBytes(data)])
		.stream()
		.pipeThrough(new DecompressionStream('gzip'));
	return new Uint8Array(await new Response(stream).arrayBuffer());
};

const packPayload = (entries: ArchiveEntry[]): Uint8Array => {
	let size = 4;
	const names = entries.map((entry) => encoder.encode(entry.name));
	for (let i = 0; i < entries.length; i++) {
		size += 2 + names[i].length + 4 + entries[i].data.length;
	}
	const out = new Uint8Array(size);
	const view = new DataView(out.buffer);
	view.setUint32(0, entries.length, true);
	let offset = 4;
	for (let i = 0; i < entries.length; i++) {
		view.setUint16(offset, names[i].length, true);
		offset += 2;
		out.set(names[i], offset);
		offset += names[i].length;
		view.setUint32(offset, entries[i].data.length, true);
		offset += 4;
		out.set(entries[i].data, offset);
		offset += entries[i].data.length;
	}
	return out;
};

const unpackPayload = (bytes: Uint8Array): Map<string, Uint8Array> => {
	if (bytes.length < 4) {
		throw new Error('Not a valid project file (archive payload too small).');
	}
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const count = view.getUint32(0, true);
	const files = new Map<string, Uint8Array>();
	let offset = 4;
	for (let i = 0; i < count; i++) {
		if (offset + 2 > bytes.length) {
			throw new Error('Not a valid project file (truncated archive).');
		}
		const nameLen = view.getUint16(offset, true);
		offset += 2;
		if (offset + nameLen + 4 > bytes.length) {
			throw new Error('Not a valid project file (truncated archive).');
		}
		const name = decoder.decode(bytes.subarray(offset, offset + nameLen));
		offset += nameLen;
		const dataLen = view.getUint32(offset, true);
		offset += 4;
		if (offset + dataLen > bytes.length) {
			throw new Error('Not a valid project file (truncated archive).');
		}
		files.set(name, bytes.subarray(offset, offset + dataLen).slice());
		offset += dataLen;
	}
	return files;
};

/** Pack named entries into a lossless CMSP container. Not a ZIP file. */
export const packCmsproj = async (entries: ArchiveEntry[]): Promise<Uint8Array> => {
	const compressed = await gzip(packPayload(entries));
	const out = new Uint8Array(HEADER_SIZE + compressed.length);
	out.set(MAGIC, 0);
	out[4] = CONTAINER_VERSION;
	out[5] = COMPRESSION_GZIP;
	out[6] = 0;
	out[7] = 0;
	out.set(compressed, HEADER_SIZE);
	return out;
};

/** Unpack a CMSP container back to the original entry bytes. */
export const unpackCmsproj = async (bytes: Uint8Array): Promise<Map<string, Uint8Array>> => {
	if (!looksLikeMagic(bytes)) {
		throw new Error('Not a Cricut Marker Studio project file.');
	}
	if (bytes[4] !== CONTAINER_VERSION) {
		throw new Error('This project was saved by a newer version of the app.');
	}
	if (bytes[5] !== COMPRESSION_GZIP) {
		throw new Error('Unsupported project compression.');
	}
	const payload = await gunzip(bytes.subarray(HEADER_SIZE));
	return unpackPayload(payload);
};
