import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

const PREFIX = '/__cms/';
const ROOTS = '__roots__';
const READ_EXT = new Set(['.pdf', '.cmsproj']);
const WRITE_EXT = new Set(['.cmsproj']);
const MAX_WRITE_BYTES = 256 * 1024 * 1024;

const sendJson = (res: ServerResponse, status: number, body: unknown) => {
	res.statusCode = status;
	res.setHeader('Content-Type', 'application/json');
	res.end(JSON.stringify(body));
};

const isLocalRequest = (req: IncomingMessage): boolean =>
	/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host ?? '') &&
	req.headers['x-cms-local'] === '1';

const extOf = (p: string) => path.extname(p).toLowerCase();

const listDrives = (): string[] => {
	const drives: string[] = [];
	for (let c = 65; c <= 90; c++) {
		const root = `${String.fromCharCode(c)}:\\`;
		try {
			if (fs.existsSync(root)) drives.push(root);
		} catch {
			// ignore
		}
	}
	return drives;
};

const readBody = (req: IncomingMessage): Promise<Buffer> =>
	new Promise((resolve, reject) => {
		const chunks: Buffer[] = [];
		let size = 0;
		req.on('data', (chunk: Buffer) => {
			size += chunk.length;
			if (size > MAX_WRITE_BYTES) {
				reject(new Error('Payload too large'));
				req.destroy();
				return;
			}
			chunks.push(chunk);
		});
		req.on('end', () => resolve(Buffer.concat(chunks)));
		req.on('error', reject);
	});

const handle = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
	const url = new URL(req.url ?? '', 'http://localhost');
	if (!url.pathname.startsWith(PREFIX)) return next();
	if (!isLocalRequest(req)) return sendJson(res, 403, { error: 'Forbidden' });

	const route = url.pathname.slice(PREFIX.length);
	const isWin = process.platform === 'win32';

	try {
		if (route === 'ping') {
			return sendJson(res, 200, {
				ok: true,
				home: os.homedir(),
				sep: path.sep,
				platform: process.platform,
			});
		}

		if (route === 'list') {
			const dirParam = url.searchParams.get('dir') ?? '';
			if (dirParam === ROOTS && isWin) {
				return sendJson(res, 200, {
					dir: ROOTS,
					parent: null,
					entries: listDrives().map((d) => ({ name: d, kind: 'dir', path: d })),
				});
			}
			const dir = path.resolve(dirParam || os.homedir());
			const dirents = fs.readdirSync(dir, { withFileTypes: true });
			const entries: { name: string; kind: 'dir' | 'file'; path: string }[] = [];
			for (const d of dirents) {
				if (d.name.startsWith('.')) continue;
				const full = path.join(dir, d.name);
				let isDir = d.isDirectory();
				let isFile = d.isFile();
				if (d.isSymbolicLink()) {
					try {
						const st = fs.statSync(full);
						isDir = st.isDirectory();
						isFile = st.isFile();
					} catch {
						continue;
					}
				}
				if (isDir) entries.push({ name: d.name, kind: 'dir', path: full });
				else if (isFile && READ_EXT.has(extOf(d.name))) {
					entries.push({ name: d.name, kind: 'file', path: full });
				}
			}
			entries.sort((a, b) =>
				a.kind === b.kind
					? a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
					: a.kind === 'dir'
						? -1
						: 1
			);
			const up = path.dirname(dir);
			const parent = up !== dir ? up : isWin ? ROOTS : null;
			return sendJson(res, 200, { dir, parent, entries });
		}

		if (route === 'file') {
			const target = url.searchParams.get('path') ?? '';
			if (!path.isAbsolute(target)) {
				return sendJson(res, 400, { error: 'Absolute path required' });
			}
			const ext = extOf(target);

			if (req.method === 'GET') {
				if (!READ_EXT.has(ext)) return sendJson(res, 403, { error: 'File type not allowed' });
				const st = fs.statSync(target);
				if (!st.isFile()) return sendJson(res, 404, { error: 'Not a file' });
				res.statusCode = 200;
				res.setHeader(
					'Content-Type',
					ext === '.pdf' ? 'application/pdf' : 'application/octet-stream'
				);
				res.setHeader('Content-Length', String(st.size));
				fs.createReadStream(target).pipe(res);
				return;
			}

			if (req.method === 'PUT') {
				if (!WRITE_EXT.has(ext)) return sendJson(res, 403, { error: 'Only .cmsproj can be written' });
				const body = await readBody(req);
				fs.writeFileSync(target, body);
				return sendJson(res, 200, { ok: true, path: target });
			}

			return sendJson(res, 405, { error: 'Method not allowed' });
		}

		return sendJson(res, 404, { error: 'Unknown route' });
	} catch (err) {
		const code = (err as NodeJS.ErrnoException).code;
		const status = code === 'ENOENT' ? 404 : code === 'EACCES' || code === 'EPERM' ? 403 : 400;
		return sendJson(res, status, {
			error: err instanceof Error ? err.message : 'Request failed',
			code,
		});
	}
};

/** Localhost-only file API for project save/load (real absolute paths). */
export const localFilesPlugin = (): Plugin => ({
	name: 'cms-local-files',
	configureServer(server) {
		server.middlewares.use((req, res, next) => void handle(req, res, next));
	},
	configurePreviewServer(server) {
		server.middlewares.use((req, res, next) => void handle(req, res, next));
	},
});
