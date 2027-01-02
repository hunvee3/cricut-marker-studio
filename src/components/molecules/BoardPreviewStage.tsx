import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Box, Button, Slider, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import type { BoardFoldCrease, BoardGeometry, BoardSettings } from '../../board/types';
import { computeBoardFoldFrame, getBoardFoldCreases, getBoardFoldStageLabelKey } from '../../helpers/boardFoldKinematics';
import { useI18n } from '../../i18n/useI18n';
import { Board2DPreview } from './Board2DPreview';

const Board3DPreview = lazy(() => import('./Board3DPreview'));

export type BoardPreviewStageProps = {
	settings: BoardSettings;
	geometry: BoardGeometry;
	creases?: BoardFoldCrease[];
	artworkUrl?: string | null;
	defaultMode?: '2d' | '3d';
};

const FOLD_SECONDS = 4;

const motionOff = {
	'@media (prefers-reduced-motion: reduce)': {
		transition: 'none', animation: 'none',
		'& *, & *::before, & *::after': { transition: 'none !important', animation: 'none !important' },
	},
} as const;

const prefersReducedMotion = (): boolean =>
	typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type BoundaryProps = { fallback: ReactNode; children: ReactNode };
type BoundaryState = { failed: boolean };

class Board3DErrorBoundary extends Component<BoundaryProps, BoundaryState> {
	state: BoundaryState = { failed: false };

	static getDerivedStateFromError(): BoundaryState {
		return { failed: true };
	}

	render() {
		if (this.state.failed) return this.props.fallback;
		return this.props.children;
	}
}

export function BoardPreviewStage({
	settings,
	geometry,
	creases,
	artworkUrl,
	defaultMode,
}: BoardPreviewStageProps) {
	const { t } = useI18n();
	const [mode, setMode] = useState<'2d' | '3d'>(defaultMode ?? '2d');
	const [progress, setProgress] = useState(0);
	const [playing, setPlaying] = useState(false);
	const [cameraResetKey, setCameraResetKey] = useState(0);
	const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
	const [previewFailed, setPreviewFailed] = useState(false);
	const progressRef = useRef(0);
	const directionRef = useRef(1);
	const playingRef = useRef(false);
	const isFlat = geometry.rows === 1 && geometry.cols === 1;

	useEffect(() => {
		playingRef.current = playing;
	}, [playing]);

	useEffect(() => {
		progressRef.current = progress;
	}, [progress]);

	useEffect(() => {
		const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
		const onChange = () => {
			setReducedMotion(mq.matches);
			if (mq.matches) setPlaying(false);
		};
		mq.addEventListener('change', onChange);
		return () => mq.removeEventListener('change', onChange);
	}, []);

	useEffect(() => {
		playingRef.current = false;
		setPlaying(false);
		setProgress(0);
		progressRef.current = 0;
		directionRef.current = 1;
	}, [geometry.rows, geometry.cols]);

	useEffect(() => {
		if (mode === '2d') {
			playingRef.current = false;
			setPlaying(false);
			setPreviewFailed(false);
		}
	}, [mode]);

	useEffect(() => {
		if (!playing || reducedMotion || mode !== '3d' || isFlat) return;
		let raf = 0;
		let last = performance.now();
		const tick = (now: number) => {
			if (!playingRef.current) return;
			const dt = (now - last) / 1000;
			last = now;
			let next = progressRef.current + directionRef.current * (dt / FOLD_SECONDS);
			if (next >= 1) {
				next = 1;
				directionRef.current = -1;
			} else if (next <= 0) {
				next = 0;
				directionRef.current = 1;
			}
			progressRef.current = next;
			setProgress(next);
			raf = requestAnimationFrame(tick);
		};
		raf = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(raf);
	}, [playing, reducedMotion, mode, isFlat]);

	const derivedCreases = useMemo(() => {
		if (creases) return creases;
		return getBoardFoldCreases({
			rows: geometry.rows,
			cols: geometry.cols,
			cellWidthMm: geometry.cell.widthMm,
			cellHeightMm: geometry.cell.heightMm,
			boardThicknessMm: settings.boardThicknessMm,
			progress: 0,
		});
	}, [creases, geometry.rows, geometry.cols, geometry.cell.widthMm, geometry.cell.heightMm, settings.boardThicknessMm]);

	const frame = useMemo(
		() => computeBoardFoldFrame({
			rows: geometry.rows,
			cols: geometry.cols,
			cellWidthMm: geometry.cell.widthMm,
			cellHeightMm: geometry.cell.heightMm,
			boardThicknessMm: settings.boardThicknessMm,
			progress,
		}),
		[geometry.rows, geometry.cols, geometry.cell.widthMm, geometry.cell.heightMm, settings.boardThicknessMm, progress]
	);

	const togglePlay = () => {
		if (isFlat) return;
		if (reducedMotion) {
			playingRef.current = false;
			setPlaying(false);
			const next = progressRef.current >= 1 ? 0 : 1;
			progressRef.current = next;
			directionRef.current = next >= 1 ? -1 : 1;
			setProgress(next);
			return;
		}
		setPlaying((prev) => {
			if (prev) {
				playingRef.current = false;
				return false;
			}
			if (progressRef.current >= 1) directionRef.current = -1;
			else if (progressRef.current <= 0) directionRef.current = 1;
			playingRef.current = true;
			return true;
		});
	};

	const fallback = (
		<Box sx={{ minHeight: 360, display: 'flex', alignItems: 'center', justifyContent: 'center', px: 2, bgcolor: 'background.paper' }}>
			<Typography variant="body2" sx={{ textAlign: 'center' }}>{t('boardWebglUnavailable')}</Typography>
		</Box>
	);

	return (
		<Box sx={{ width: '100%', ...motionOff }}>
			<Stack direction="row" alignItems="center" flexWrap="wrap" useFlexGap spacing={1} sx={{ mb: 1 }}>
				<ToggleButtonGroup
					exclusive
					size="small"
					value={mode}
					aria-label={`${t('boardPreview2D')} / ${t('boardPreview3D')}`}
					onChange={(_, value: '2d' | '3d' | null) => {
						if (value !== null) setMode(value);
					}}
					sx={motionOff}
				>
					<ToggleButton value="2d" aria-label={t('boardPreview2D')} sx={motionOff}>
						{t('boardPreview2D')}
					</ToggleButton>
					<ToggleButton value="3d" aria-label={t('boardPreview3D')} sx={motionOff}>
						{t('boardPreview3D')}
					</ToggleButton>
				</ToggleButtonGroup>

				{mode === '3d' ? (
					<>
						<Button
							type="button"
							size="small"
							aria-label={playing ? t('boardFoldPause') : t('boardFoldPlay')}
							onClick={togglePlay}
							disabled={isFlat}
							sx={motionOff}
						>
							{playing ? t('boardFoldPause') : t('boardFoldPlay')}
						</Button>
						<Button
							type="button"
							size="small"
							aria-label={t('boardResetCamera')}
							onClick={() => setCameraResetKey((key) => key + 1)}
							sx={motionOff}
						>
							{t('boardResetCamera')}
						</Button>
					</>
				) : null}
			</Stack>

			{mode === '3d' ? (
				<Box sx={{ px: 0.5, pb: 1 }}>
					<Typography id="board-stage-fold-progress-label" variant="caption" color="text.secondary">
						{t('boardFoldProgress')}
					</Typography>
					<Slider
						size="small"
						min={0}
						max={100}
						step={0.1}
						value={progress * 100}
						disabled={isFlat}
						aria-labelledby="board-stage-fold-progress-label"
						aria-label={t('boardFoldProgress')}
						getAriaValueText={(value) => `${Math.round(value)}%`}
						onChange={(_, value) => {
							const pct = Array.isArray(value) ? value[0] : value;
							const next = Math.min(1, Math.max(0, pct / 100));
							playingRef.current = false;
							setPlaying(false);
							progressRef.current = next;
							directionRef.current = next >= 1 ? -1 : next <= 0 ? 1 : directionRef.current;
							setProgress(next);
						}}
						sx={motionOff}
					/>
					<Typography variant="caption" color="text.secondary" role="status">
						{t(getBoardFoldStageLabelKey(frame.stage))}
					</Typography>
				</Box>
			) : null}

			{mode === '2d' ? (
				<Board2DPreview settings={settings} geometry={geometry} creases={derivedCreases} artworkUrl={artworkUrl} />
			) : previewFailed ? (
				fallback
			) : (
				<Box sx={{ width: '100%', minHeight: 360, height: 480 }}>
					<Board3DErrorBoundary key={mode} fallback={fallback}>
						<Suspense
							fallback={(
								<Box role="status" sx={{ minHeight: 360, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
									<Typography variant="body2">{t('boardLoading3D')}</Typography>
								</Box>
							)}
						>
							<Board3DPreview
								settings={settings}
								geometry={geometry}
								artworkUrl={artworkUrl}
								progress={progress}
								cameraResetKey={cameraResetKey}
								onUnavailable={() => setPreviewFailed(true)}
							/>
						</Suspense>
					</Board3DErrorBoundary>
				</Box>
			)}
		</Box>
	);
}

export default BoardPreviewStage;
