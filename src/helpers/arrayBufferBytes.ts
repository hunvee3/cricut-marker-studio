/** Copy into a Uint8Array backed by a plain ArrayBuffer for Blob/File/fetch. */
export const arrayBufferBytes = (bytes: Uint8Array): Uint8Array<ArrayBuffer> => {
	const copy = new Uint8Array(bytes.byteLength);
	copy.set(bytes);
	return copy;
};
