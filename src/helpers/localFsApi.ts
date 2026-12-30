export type LocalFsInfo = { home: string; sep: string; platform: string };

export type LocalFsEntry = { name: string; kind: 'dir' | 'file'; path: string };

export type LocalFsListing = {
	dir: string;
	parent: string | null;
	entries: LocalFsEntry[];
};

export const ROOTS_DIR = '__roots__';

const HEADERS = { 'X-CMS-Local': '1' };

const errorFrom = async (res: Response): Promise<Error> => {
	try {
		const body = (await res.json()) as { error?: string };
		return new Error(body.error ?? `Request failed (${res.status})`);
	} catch {
		return new Error(`Request failed (${res.status})`);
	}
};

let pingPromise: Promise<LocalFsInfo | null> | null = null;

/** Resolves to server info, or null when the local file API is unavailable. */
export const pingLocalFs = (): Promise<LocalFsInfo | null> => {
	if (!pingPromise) {
		pingPromise = fetch('/__cms/ping', { headers: HEADERS })
			.then(async (res) => {
				if (!res.ok) return null;
				const type = res.headers.get('content-type') ?? '';
				if (!type.includes('application/json')) return null;
				const body = (await res.json()) as { ok?: boolean } & LocalFsInfo;
				return body.ok ? { home: body.home, sep: body.sep, platform: body.platform } : null;
			})
			.catch(() => null);
	}
	return pingPromise;
};

export const listLocalDir = async (dir: string): Promise<LocalFsListing> => {
	const res = await fetch(`/__cms/list?dir=${encodeURIComponent(dir)}`, { headers: HEADERS });
	if (!res.ok) throw await errorFrom(res);
	return (await res.json()) as LocalFsListing;
};

export const baseName = (p: string): string => p.split(/[\\/]/).filter(Boolean).pop() ?? p;

export const dirName = (p: string): string => {
	const idx = Math.max(p.lastIndexOf('\\'), p.lastIndexOf('/'));
	return idx > 0 ? p.slice(0, idx) : p;
};

export const readLocalBlob = async (p: string): Promise<Blob> => {
	const res = await fetch(`/__cms/file?path=${encodeURIComponent(p)}`, { headers: HEADERS });
	if (!res.ok) throw await errorFrom(res);
	return res.blob();
};

export const readLocalPdf = async (p: string): Promise<File> => {
	const blob = await readLocalBlob(p);
	return new File([blob], baseName(p), { type: 'application/pdf' });
};

export const readLocalText = async (p: string): Promise<string> => {
	const blob = await readLocalBlob(p);
	return blob.text();
};

export const readLocalBytes = async (p: string): Promise<Uint8Array> => {
	const blob = await readLocalBlob(p);
	return new Uint8Array(await blob.arrayBuffer());
};

export const writeLocalText = async (p: string, text: string): Promise<void> => {
	const res = await fetch(`/__cms/file?path=${encodeURIComponent(p)}`, {
		method: 'PUT',
		headers: { ...HEADERS, 'Content-Type': 'application/json' },
		body: text,
	});
	if (!res.ok) throw await errorFrom(res);
};

export const writeLocalBytes = async (p: string, bytes: Uint8Array): Promise<void> => {
	const copy = new Uint8Array(bytes.byteLength);
	copy.set(bytes);
	const res = await fetch(`/__cms/file?path=${encodeURIComponent(p)}`, {
		method: 'PUT',
		headers: { ...HEADERS, 'Content-Type': 'application/octet-stream' },
		body: copy,
	});
	if (!res.ok) throw await errorFrom(res);
};
