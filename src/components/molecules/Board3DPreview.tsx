import { useEffect, useRef, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { BoardGeometry, BoardSettings } from '../../board/types';
import { computeBoardFoldFrame } from '../../helpers/boardFoldKinematics';
import { useI18n } from '../../i18n/useI18n';

export type Board3DPreviewProps = {
	settings: BoardSettings;
	geometry: BoardGeometry;
	artworkUrl?: string | null;
	progress: number;
	cameraResetKey: number;
	onUnavailable?: () => void;
};

const KRAFT = '#c4a574';
const CHIPBOARD = '#b08968';
const MIN_HEIGHT = 400;
const TINY_THICKNESS_MM = 0.2;

const pos = (n: number, fallback: number) => (Number.isFinite(n) && n > 0 ? n : fallback);

const clampProgress = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0);

const thicknessOf = (mm: number) => (Number.isFinite(mm) && mm > 0 ? mm : TINY_THICKNESS_MM);

const drawFitted = (
	ctx: CanvasRenderingContext2D,
	img: HTMLImageElement,
	dw: number,
	dh: number,
	fit: BoardSettings['imageFit']
) => {
	const iw = img.naturalWidth || img.width;
	const ih = img.naturalHeight || img.height;
	if (iw <= 0 || ih <= 0) return;
	if (fit === 'stretch') {
		ctx.drawImage(img, 0, 0, dw, dh);
		return;
	}
	const scale = fit === 'crop' ? Math.max(dw / iw, dh / ih) : Math.min(dw / iw, dh / ih);
	const w = iw * scale;
	const h = ih * scale;
	ctx.drawImage(img, (dw - w) / 2, (dh - h) / 2, w, h);
};

const cameraPose = (span: number, aspect: number) => {
	const fov = THREE.MathUtils.degToRad(42);
	const fit = Math.max(80, span) * 0.72;
	const distH = fit / Math.tan(fov / 2);
	const distW = fit / (Math.tan(fov / 2) * Math.max(aspect, 0.2));
	const dist = Math.max(distH, distW);
	const dir = new THREE.Vector3(0.42, 0.92, 0.78).normalize();
	return {
		position: dir.multiplyScalar(dist),
		target: new THREE.Vector3(0, 0, 0),
	};
};

const applyCameraPose = (api: SceneApi) => {
	const pose = cameraPose(api.span, api.camera.aspect);
	api.camera.position.copy(pose.position);
	api.controls.target.copy(pose.target);
	api.controls.minDistance = Math.max(20, api.span * 0.25);
	api.controls.maxDistance = Math.max(400, api.span * 8);
	api.controls.update();
	api.controls.saveState();
};

type PanelRig = { hinge: THREE.Group; mesh: THREE.Mesh };

type SceneApi = {
	renderer: THREE.WebGLRenderer;
	scene: THREE.Scene;
	camera: THREE.PerspectiveCamera;
	controls: OrbitControls;
	root: THREE.Group;
	panels: Map<string, PanelRig>;
	geometries: THREE.BufferGeometry[];
	materials: THREE.Material[];
	textures: THREE.Texture[];
	kraft: THREE.MeshStandardMaterial;
	chipboard: THREE.MeshStandardMaterial;
	artwork: THREE.MeshStandardMaterial;
	span: number;
};

const disposePanels = (api: SceneApi) => {
	for (const rig of api.panels.values()) {
		rig.hinge.removeFromParent();
		rig.mesh.removeFromParent();
	}
	api.panels.clear();
	api.root.clear();
	for (const geo of api.geometries) geo.dispose();
	api.geometries.length = 0;
};

const disposeTextures = (api: SceneApi) => {
	api.artwork.map = null;
	api.artwork.needsUpdate = true;
	for (const tex of api.textures) tex.dispose();
	api.textures.length = 0;
};

const sliceTopFaceUvs = (
	geo: THREE.BoxGeometry,
	u0: number,
	v0: number,
	du: number,
	dv: number
) => {
	const uv = geo.getAttribute('uv');
	const group = geo.groups[2];
	if (!uv || !group) return;
	const start = group.start;
	const end = group.start + group.count;
	const seen = new Set<number>();
	const index = geo.getIndex();
	if (index) {
		for (let i = start; i < end; i++) seen.add(index.getX(i));
	} else {
		for (let i = start; i < end; i++) seen.add(i);
	}
	for (const i of seen) {
		uv.setXY(i, u0 + uv.getX(i) * du, v0 + uv.getY(i) * dv);
	}
	uv.needsUpdate = true;
};

const applyFrame = (api: SceneApi, geometry: BoardGeometry, thicknessMm: number, progress: number) => {
	const frame = computeBoardFoldFrame({
		rows: geometry.rows,
		cols: geometry.cols,
		cellWidthMm: geometry.cell.widthMm,
		cellHeightMm: geometry.cell.heightMm,
		boardThicknessMm: thicknessMm,
		progress: clampProgress(progress),
	});
	for (const panel of frame.panels) {
		const rig = api.panels.get(panel.cellId);
		if (!rig) continue;
		rig.hinge.position.set(panel.position[0], panel.position[1], panel.position[2]);
		rig.hinge.quaternion.set(panel.quaternion[0], panel.quaternion[1], panel.quaternion[2], panel.quaternion[3]);
		rig.mesh.position.set(panel.panelOffset[0], panel.panelOffset[1], panel.panelOffset[2]);
	}
};

const canvasSize = (unfoldedW: number, unfoldedH: number, maxTex: number) => {
	const cap = Math.max(1, Math.min(4096, maxTex));
	const longest = Math.max(unfoldedW, unfoldedH, 1);
	const pxPerMm = Math.min(8, cap / longest);
	return {
		width: Math.max(1, Math.min(cap, Math.round(unfoldedW * pxPerMm))),
		height: Math.max(1, Math.min(cap, Math.round(unfoldedH * pxPerMm))),
	};
};

const paintPlaceholder = (
	ctx: CanvasRenderingContext2D,
	geometry: BoardGeometry,
	paper: string,
	stroke: string,
	ink: string
) => {
	const { width, height } = ctx.canvas;
	ctx.fillStyle = paper;
	ctx.fillRect(0, 0, width, height);
	ctx.strokeStyle = stroke;
	ctx.fillStyle = ink;
	ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) * 0.004));
	const unfoldedW = Math.max(1, geometry.unfolded.widthMm);
	const unfoldedH = Math.max(1, geometry.unfolded.heightMm);
	for (const cell of geometry.cells) {
		const x = (cell.boardRect.xMm / unfoldedW) * width;
		const y = (cell.boardRect.yMm / unfoldedH) * height;
		const w = (cell.boardRect.widthMm / unfoldedW) * width;
		const h = (cell.boardRect.heightMm / unfoldedH) * height;
		ctx.strokeRect(x, y, w, h);
		const label = `${cell.row + 1},${cell.col + 1}`;
		const font = Math.max(12, Math.min(w, h) * 0.22);
		ctx.font = `${Math.round(font)}px sans-serif`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(label, x + w / 2, y + h / 2);
	}
};

const makeTexture = (canvas: HTMLCanvasElement, anisotropy: number) => {
	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.wrapS = THREE.ClampToEdgeWrapping;
	texture.wrapT = THREE.ClampToEdgeWrapping;
	texture.anisotropy = anisotropy;
	texture.needsUpdate = true;
	return texture;
};

export default function Board3DPreview({
	settings,
	geometry,
	artworkUrl,
	progress,
	cameraResetKey,
	onUnavailable,
}: Board3DPreviewProps) {
	const { t } = useI18n();
	const theme = useTheme();
	const hostRef = useRef<HTMLDivElement | null>(null);
	const apiRef = useRef<SceneApi | null>(null);
	const onUnavailableRef = useRef(onUnavailable);
	const notifiedRef = useRef(false);
	const progressRef = useRef(progress);
	const [webglFailed, setWebglFailed] = useState(false);
	const [sceneReady, setSceneReady] = useState(false);
	const [artError, setArtError] = useState(false);

	const thicknessMm = thicknessOf(settings.boardThicknessMm);
	const cellW = pos(geometry.cell.widthMm, 1);
	const cellH = pos(geometry.cell.heightMm, 1);
	const unfoldedW = pos(geometry.unfolded.widthMm, cellW * geometry.cols);
	const unfoldedH = pos(geometry.unfolded.heightMm, cellH * geometry.rows);
	const paper = theme.palette.background.paper;
	const ink = theme.palette.text.primary;
	const stroke = theme.palette.divider;
	const hasArtwork = typeof artworkUrl === 'string' && artworkUrl.length > 0;

	useEffect(() => {
		onUnavailableRef.current = onUnavailable;
	}, [onUnavailable]);

	useEffect(() => {
		progressRef.current = progress;
	}, [progress]);

	useEffect(() => {
		const host = hostRef.current;
		if (!host) return;

		let renderer: THREE.WebGLRenderer;
		try {
			renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
		} catch {
			setWebglFailed(true);
			if (!notifiedRef.current) {
				notifiedRef.current = true;
				onUnavailableRef.current?.();
			}
			return;
		}

		let disposed = false;
		const notifyUnavailable = () => {
			if (disposed || notifiedRef.current) return;
			notifiedRef.current = true;
			setWebglFailed(true);
			onUnavailableRef.current?.();
		};

		const onLost = (event: Event) => {
			event.preventDefault();
			notifyUnavailable();
		};
		renderer.domElement.addEventListener('webglcontextlost', onLost);

		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
		renderer.outputColorSpace = THREE.SRGBColorSpace;
		renderer.domElement.style.display = 'block';
		renderer.domElement.style.width = '100%';
		renderer.domElement.style.height = '100%';
		renderer.domElement.setAttribute('aria-hidden', 'true');
		host.appendChild(renderer.domElement);

		const scene = new THREE.Scene();
		scene.background = new THREE.Color(paper);
		const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 20000);
		const pose = cameraPose(Math.max(unfoldedW, unfoldedH), 1);
		camera.position.copy(pose.position);
		camera.lookAt(pose.target);

		const controls = new OrbitControls(camera, renderer.domElement);
		controls.enableDamping = true;
		controls.enablePan = true;
		controls.enableZoom = true;
		controls.enableRotate = true;
		controls.target.copy(pose.target);
		controls.minDistance = Math.max(20, Math.max(unfoldedW, unfoldedH) * 0.25);
		controls.maxDistance = Math.max(400, Math.max(unfoldedW, unfoldedH) * 6);
		controls.update();
		controls.saveState();

		scene.add(new THREE.AmbientLight(0xffffff, 0.55));
		scene.add(new THREE.HemisphereLight(0xffffff, 0x6b5a48, 0.42));
		const key = new THREE.DirectionalLight(0xffffff, 0.9);
		key.position.set(0.45, 1.15, 0.55);
		scene.add(key);

		const root = new THREE.Group();
		scene.add(root);

		const kraft = new THREE.MeshStandardMaterial({
			color: KRAFT, roughness: 0.86, metalness: 0.02, depthTest: true, depthWrite: true,
		});
		const chipboard = new THREE.MeshStandardMaterial({
			color: CHIPBOARD, roughness: 0.9, metalness: 0, depthTest: true, depthWrite: true,
		});
		const artwork = new THREE.MeshStandardMaterial({
			color: '#ffffff', roughness: 0.72, metalness: 0, depthTest: true, depthWrite: true,
		});

		const api: SceneApi = {
			renderer, scene, camera, controls, root,
			panels: new Map(), geometries: [], materials: [kraft, chipboard, artwork], textures: [],
			kraft, chipboard, artwork, span: Math.max(unfoldedW, unfoldedH),
		};
		apiRef.current = api;

		const resize = () => {
			const w = Math.max(1, host.clientWidth);
			const h = Math.max(1, host.clientHeight);
			renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
			camera.aspect = w / h;
			camera.updateProjectionMatrix();
			renderer.setSize(w, h, false);
			const atHome =
				camera.position.distanceTo(controls.position0) < 0.75 &&
				controls.target.distanceTo(controls.target0) < 0.75;
			if (atHome) applyCameraPose(api);
		};
		resize();
		const observer = new ResizeObserver(resize);
		observer.observe(host);

		let raf = 0;
		const tick = () => {
			if (disposed) return;
			controls.update();
			renderer.render(scene, camera);
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		setSceneReady(true);
		setWebglFailed(false);

		return () => {
			disposed = true;
			cancelAnimationFrame(raf);
			observer.disconnect();
			renderer.domElement.removeEventListener('webglcontextlost', onLost);
			disposePanels(api);
			disposeTextures(api);
			for (const mat of api.materials) mat.dispose();
			controls.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
			renderer.domElement.remove();
			apiRef.current = null;
			setSceneReady(false);
		};
		// Viewport lifetime is the host node; theme, size, and fold updates run in later effects.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		const api = apiRef.current;
		if (!api) return;
		api.scene.background = new THREE.Color(paper);
	}, [paper, sceneReady]);

	useEffect(() => {
		const api = apiRef.current;
		if (!api) return;
		disposePanels(api);

		const unfoldedWidth = Math.max(1, unfoldedW);
		const unfoldedHeight = Math.max(1, unfoldedH);
		for (const cell of geometry.cells) {
			const geo = new THREE.BoxGeometry(cellW, thicknessMm, cellH);
			const u0 = cell.boardRect.xMm / unfoldedWidth;
			const du = cell.boardRect.widthMm / unfoldedWidth;
			const dv = cell.boardRect.heightMm / unfoldedHeight;
			const v0 = 1 - (cell.boardRect.yMm + cell.boardRect.heightMm) / unfoldedHeight;
			sliceTopFaceUvs(geo, u0, v0, du, dv);
			api.geometries.push(geo);
			const mesh = new THREE.Mesh(geo, [api.kraft, api.kraft, api.artwork, api.chipboard, api.kraft, api.kraft]);
			const hinge = new THREE.Group();
			hinge.add(mesh);
			api.panels.set(cell.id, { hinge, mesh });
		}

		const built = computeBoardFoldFrame({
			rows: geometry.rows,
			cols: geometry.cols,
			cellWidthMm: geometry.cell.widthMm,
			cellHeightMm: geometry.cell.heightMm,
			boardThicknessMm: thicknessMm,
			progress: clampProgress(progressRef.current),
		});
		for (const panel of built.panels) {
			const rig = api.panels.get(panel.cellId);
			if (!rig) continue;
			if (panel.parentId) {
				api.panels.get(panel.parentId)?.hinge.add(rig.hinge);
			} else {
				api.scene.add(rig.hinge);
			}
		}
		applyFrame(api, geometry, thicknessMm, progressRef.current);

		const span = Math.max(unfoldedW, unfoldedH);
		api.span = span;
		api.camera.near = Math.max(0.1, span * 0.01);
		api.camera.far = Math.max(2000, span * 20);
		api.camera.updateProjectionMatrix();
		applyCameraPose(api);
	}, [sceneReady, geometry, cellW, cellH, thicknessMm, unfoldedW, unfoldedH]);

	useEffect(() => {
		const api = apiRef.current;
		if (!api) return;
		applyFrame(api, geometry, thicknessMm, progress);
	}, [progress, sceneReady, geometry, thicknessMm]);

	useEffect(() => {
		const api = apiRef.current;
		if (!api) return;
		api.controls.reset();
	}, [cameraResetKey, sceneReady]);

	useEffect(() => {
		const api = apiRef.current;
		if (!api || !sceneReady) return;

		let cancelled = false;

		const assignCanvas = (canvas: HTMLCanvasElement) => {
			disposeTextures(api);
			const texture = makeTexture(canvas, Math.min(8, api.renderer.capabilities.getMaxAnisotropy()));
			api.textures.push(texture);
			api.artwork.map = texture;
			api.artwork.color.set('#ffffff');
			api.artwork.needsUpdate = true;
		};

		const paintFallback = () => {
			const size = canvasSize(unfoldedW, unfoldedH, api.renderer.capabilities.maxTextureSize);
			const canvas = document.createElement('canvas');
			canvas.width = size.width;
			canvas.height = size.height;
			const ctx = canvas.getContext('2d');
			if (!ctx) return;
			paintPlaceholder(ctx, geometry, paper, stroke, ink);
			assignCanvas(canvas);
		};

		if (!hasArtwork || !artworkUrl) {
			setArtError(false);
			paintFallback();
			return () => {
				cancelled = true;
			};
		}

		paintFallback();
		const img = new Image();
		const needsCors = !artworkUrl.startsWith('data:') && !artworkUrl.startsWith('blob:');
		if (needsCors) img.crossOrigin = 'anonymous';
		img.onload = () => {
			if (cancelled || apiRef.current !== api) return;
			const size = canvasSize(unfoldedW, unfoldedH, api.renderer.capabilities.maxTextureSize);
			const canvas = document.createElement('canvas');
			canvas.width = size.width;
			canvas.height = size.height;
			const ctx = canvas.getContext('2d');
			if (!ctx) {
				setArtError(true);
				paintFallback();
				return;
			}
			ctx.fillStyle = paper;
			ctx.fillRect(0, 0, canvas.width, canvas.height);
			drawFitted(ctx, img, canvas.width, canvas.height, settings.imageFit);
			assignCanvas(canvas);
			setArtError(false);
		};
		img.onerror = () => {
			if (cancelled) return;
			setArtError(true);
			paintFallback();
		};
		img.src = artworkUrl;

		return () => {
			cancelled = true;
			img.onload = null;
			img.onerror = null;
		};
	}, [sceneReady, hasArtwork, artworkUrl, settings.imageFit, geometry, unfoldedW, unfoldedH, paper, stroke, ink]);

	const showUnavailable = webglFailed;

	return (
		<Box
			ref={hostRef}
			role="img"
			aria-label={t('boardPreview3D')}
			sx={{
				position: 'relative',
				width: '100%',
				height: '100%',
				minHeight: MIN_HEIGHT,
				overflow: 'hidden',
				touchAction: 'none',
				bgcolor: 'background.paper',
			}}
		>
			{showUnavailable ? (
				<Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2 }}>
					<Typography variant="body2" sx={{ textAlign: 'center' }}>{t('boardWebglUnavailable')}</Typography>
				</Box>
			) : null}
			{!showUnavailable && artError ? (
				<Box sx={{ position: 'absolute', top: 8, left: 8, right: 8, pointerEvents: 'none' }}>
					<Typography
						variant="body2"
						sx={{ bgcolor: 'background.paper', px: 1.5, py: 1, border: 1, borderColor: 'divider', textAlign: 'center' }}
					>
						{t('boardCouldNotLoadImage')}
					</Typography>
				</Box>
			) : null}
		</Box>
	);
}
